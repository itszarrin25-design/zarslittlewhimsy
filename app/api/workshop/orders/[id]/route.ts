import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { calculateOrderPackagingCost, calculatePackagingCostFromQuantities } from "@/lib/costing";
import type { PackagingSupply } from "@/lib/types";

async function adminClient() {
  const server = await createServerClient();
  const admin = createAdminClient();
  if (!server || !admin) return null;
  const { data } = await server.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await server.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return profile?.role === "admin" ? admin : null;
}

const patchSchema = z.object({
  status: z.enum(["received","confirmed","production","ready","packed","ready_ship","shipped","delivered","cancelled"]).optional(),
  paymentStatus: z.enum(["unpaid","verification","paid"]).optional(),
  packagingCost: z.number().nonnegative().optional(),
  courierName: z.string().max(200).optional(),
  trackingNumber: z.string().max(250).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await adminClient();
  if (!admin) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid order update." }, { status: 400 });

  const { data: current, error: currentError } = await admin.from("orders").select("id,status,payment_method").eq("order_number", id).maybeSingle();
  if (currentError || !current) return NextResponse.json({ error: currentError?.message || "Order not found." }, { status: 404 });

  const nextStatus = parsed.data.status;
  if (nextStatus && nextStatus !== current.status && (nextStatus === "cancelled" || current.status === "cancelled")) {
    const { data: lines } = await admin.from("order_items").select("product_id,quantity,selected_color_snapshot").eq("order_id", current.id);
    const productIds = [...new Set((lines || []).map((line:any)=>line.product_id).filter(Boolean))] as string[];
    if (productIds.length) {
      const { data: variants } = await admin.from("product_variants").select("id,product_id,color,stock,active").in("product_id", productIds);
      const variantFor = (line:any) => line.selected_color_snapshot ? (variants || []).find((v:any)=>v.product_id===line.product_id && String(v.color).toLowerCase()===String(line.selected_color_snapshot).toLowerCase()) : null;
      if (nextStatus === "cancelled") {
        for (const line of lines || []) {
          const v=variantFor(line);
          if(v) await admin.rpc("increment_variant_stock",{p_variant_id:v.id,p_qty:Number((line as any).quantity)});
          else await admin.rpc("increment_product_stock",{p_product_id:(line as any).product_id,p_qty:Number((line as any).quantity)});
        }
      } else if (current.status === "cancelled") {
        const reserved:{kind:"variant"|"product";id:string;qty:number}[]=[];
        for (const line of lines || []) {
          const v=variantFor(line); const qty=Number((line as any).quantity);
          const {data:ok}=v
            ? await admin.rpc("decrement_variant_stock",{p_variant_id:v.id,p_qty:qty})
            : await admin.rpc("decrement_product_stock",{p_product_id:(line as any).product_id,p_qty:qty});
          if(!ok){
            for(const r of reserved) await admin.rpc(r.kind==="variant"?"increment_variant_stock":"increment_product_stock",r.kind==="variant"?{p_variant_id:r.id,p_qty:r.qty}:{p_product_id:r.id,p_qty:r.qty});
            return NextResponse.json({ error: `Not enough stock to reopen this cancelled order${(line as any).selected_color_snapshot?` for ${(line as any).selected_color_snapshot}`:""}.` }, { status: 409 });
          }
          reserved.push({kind:v?"variant":"product",id:v?.id||(line as any).product_id,qty});
        }
      }
    }
  }

  const patch: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) patch.status = parsed.data.status;
  if (parsed.data.paymentStatus !== undefined) patch.payment_status = parsed.data.paymentStatus;
  if (parsed.data.packagingCost !== undefined) patch.packaging_cost = parsed.data.packagingCost;
  if (parsed.data.courierName !== undefined) patch.courier_name = parsed.data.courierName || null;
  if (parsed.data.trackingNumber !== undefined) patch.courier_tracking_number = parsed.data.trackingNumber || null;
  if (parsed.data.status === "delivered" && parsed.data.paymentStatus === undefined && (current.payment_method === "COD" || current.payment_method === "Cash")) patch.payment_status = "paid";
  const { error } = await admin.from("orders").update(patch).eq("order_number", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

const packSchema = z.object({
  additionalCost: z.number().nonnegative().default(0),
  completionGift: z.string().max(300).optional(),
  extraGift: z.string().max(300).optional(),
  privateGiftTierThreshold: z.number().nonnegative().optional(),
  supplyQuantities: z.record(z.number().nonnegative()).optional(),
});

async function issueCard(admin: NonNullable<ReturnType<typeof createAdminClient>>, customerId: string, series: { id: string; series_number: string }) {
  const { data: cardId, error: idError } = await admin.rpc("next_whimsy_card_id", { p_series: series.series_number });
  if (idError || !cardId) throw new Error(idError?.message || "Could not issue Whimsy Card ID.");
  const { data: card, error } = await admin.from("whimsy_cards").insert({ card_id: cardId, customer_id: customerId, series_id: series.id, progress: 0 }).select("card_id,series_id,progress,completed_at,issued_at").single();
  if (error || !card) throw new Error(error?.message || "Could not create Whimsy Card.");
  return card;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await adminClient();
  if (!admin) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  const parsed = packSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid packing details." }, { status: 400 });

  const { data: order, error: orderError } = await admin.from("orders")
    .select("id,order_number,customer_id,sticker_count,shipping_mode,extras_recorded_at,order_items(quantity)")
    .eq("order_number", id).maybeSingle();
  if (orderError || !order) return NextResponse.json({ error: orderError?.message || "Order not found." }, { status: 404 });
  if (order.extras_recorded_at) return NextResponse.json({ error: "Packing extras were already recorded for this order." }, { status: 409 });

  let remaining = Number(order.sticker_count || 0);
  let completedCards = 0;
  const stickerNames: string[] = [];
  const newCards: string[] = [];
  let warning = "";

  try {
    if (order.customer_id && remaining > 0) {
      const { data: seriesRows } = await admin.from("sticker_series").select("id,series_number,name,size,active").eq("active", true).order("series_number");
      const series = seriesRows || [];
      let { data: cards } = await admin.from("whimsy_cards").select("card_id,series_id,progress,completed_at,issued_at").eq("customer_id", order.customer_id).order("issued_at", { ascending: false });
      let card = (cards || []).find(c => !c.completed_at) || null;
      if (!card && series.length) {
        card = await issueCard(admin, order.customer_id, series[0]);
        newCards.push(card.card_id);
      }

      while (remaining > 0 && card) {
        const cardSeries = series.find(s => s.id === card?.series_id);
        const cardSize = Number(cardSeries?.size || 6);
        const { data: designs } = await admin.from("sticker_designs").select("id,name,position").eq("series_id", card.series_id).order("position");
        const { data: history } = await admin.from("sticker_history").select("design_id").eq("card_id", card.card_id);
        const sent = new Set((history || []).map(h => h.design_id));
        const next = (designs || []).find(d => !sent.has(d.id));
        if (!next) {
          await admin.from("whimsy_cards").update({ progress: cardSize, completed_at: new Date().toISOString() }).eq("card_id", card.card_id);
          completedCards += 1;
        } else {
          const { error: historyError } = await admin.from("sticker_history").insert({ card_id: card.card_id, design_id: next.id, order_id: order.id });
          if (historyError) throw new Error(historyError.message);
          stickerNames.push(next.name);
          const progress = Math.min(cardSize, Number(card.progress || 0) + 1);
          const complete = progress >= cardSize;
          const { error: cardError } = await admin.from("whimsy_cards").update({ progress, completed_at: complete ? new Date().toISOString() : null }).eq("card_id", card.card_id);
          if (cardError) throw new Error(cardError.message);
          card.progress = progress;
          remaining -= 1;
          if (!complete) continue;
          completedCards += 1;
        }

        if (remaining > 0) {
          const currentSeries = series.find(s => s.id === card?.series_id);
          const nextSeries = series.find(s => !currentSeries || s.series_number > currentSeries.series_number);
          if (!nextSeries) { warning = `${remaining} earned sticker${remaining === 1 ? "" : "s"} could not be assigned because the next sticker-card series has not been created yet.`; break; }
          card = await issueCard(admin, order.customer_id, nextSeries);
          newCards.push(card.card_id);
        }
      }
    }

    if (completedCards > 0 && !parsed.data.completionGift?.trim()) {
      return NextResponse.json({ error: "This order completes the customer’s current Whimsy Card. Add the completion gift before recording the parcel." }, { status: 400 });
    }

    const db = admin;
    async function matchingProductId(giftName:string){
      const { data: byCode } = await db.from("products").select("id").eq("code", giftName).maybeSingle();
      if (byCode?.id) return byCode.id;
      const { data: byName } = await db.from("products").select("id").ilike("name", giftName).limit(1).maybeSingle();
      return byName?.id || null;
    }
    if (order.customer_id && parsed.data.completionGift?.trim()) {
      const giftName = parsed.data.completionGift.trim();
      await admin.from("gift_history").insert({ customer_id: order.customer_id, order_id: order.id, gift_name: giftName, product_id: await matchingProductId(giftName), gift_type: "Sticker-card completion gift" });
    }
    if (order.customer_id && parsed.data.extraGift?.trim()) {
      const giftName = parsed.data.extraGift.trim();
      await admin.from("gift_history").insert({ customer_id: order.customer_id, order_id: order.id, gift_name: giftName, product_id: await matchingProductId(giftName), gift_type: parsed.data.privateGiftTierThreshold != null ? `Private spending gift · TK ${parsed.data.privateGiftTierThreshold}` : "Private gift" });
    }

    const { data: supplyRows } = await admin.from("packaging_supplies").select("id,name,kind,quantity,total_cost,capacity,active,unit,material_role").eq("active", true);
    const supplies: PackagingSupply[] = (supplyRows || []).filter((x:any)=>x.kind!=="material").map((x:any)=>({id:x.id,name:x.name,kind:x.kind,quantity:Number(x.quantity),totalCost:Number(x.total_cost),capacity:x.capacity==null?undefined:Number(x.capacity),active:x.active,unit:x.unit||"piece",materialRole:x.material_role||null}));
    const itemCount = (order.order_items || []).reduce((sum:number, line:any)=>sum + Number(line.quantity || 0), 0);
    const actualUsage = parsed.data.supplyQuantities || {};
    const automatic = Object.keys(actualUsage).length ? calculatePackagingCostFromQuantities(supplies, actualUsage) : calculateOrderPackagingCost(supplies, itemCount, Number(order.sticker_count || 0), newCards.length, order.shipping_mode === "separate" ? 2 : 1);
    const packagingCost = automatic.total + Number(parsed.data.additionalCost || 0);
    const { error: updateError } = await admin.from("orders").update({ packaging_cost: packagingCost, packaging_usage: actualUsage, status: "packed", extras_recorded_at: new Date().toISOString() }).eq("id", order.id);
    if (updateError) throw new Error(updateError.message);
    return NextResponse.json({ ok: true, stickers: stickerNames, newCards, completedCards, warning, packagingCost });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not record packing extras." }, { status: 500 });
  }
}
