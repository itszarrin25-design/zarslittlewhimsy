import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const url = new URL(request.url);
  const number = (url.searchParams.get("order") || "").trim().toUpperCase();
  const phone = (url.searchParams.get("phone") || "").replace(/\s+/g, "");
  if (!number) return NextResponse.json({ error: "Enter a Whimsy No." }, { status: 400 });

  const { data: order, error } = await admin.from("orders").select("id,order_number,status,shipping_mode,contains_preorder,courier_name,courier_tracking_number,customer_name,phone,email,delivery_address,payment_method,payment_status,product_subtotal,delivery_charge,extra_delivery_charge,special_instructions,created_at").eq("order_number", number).maybeSingle();
  if (error || !order) return NextResponse.json({ error: "That Whimsy No. could not be found." }, { status: 404 });

  const safe = {
    orderNumber: order.order_number,
    status: order.status,
    shippingMode: order.shipping_mode,
    containsPreorder: !!order.contains_preorder,
    courierName: order.courier_name,
    courierTrackingNumber: order.courier_tracking_number,
    createdAt: order.created_at,
  };

  if (!phone || phone !== String(order.phone || "").replace(/\s+/g, "")) return NextResponse.json({ safe, verified: false });

  const { data: items } = await admin.from("order_items").select("product_code_snapshot,product_name_snapshot,quantity,unit_price_snapshot").eq("order_id", order.id);
  return NextResponse.json({
    safe,
    verified: true,
    details: {
      customerName: order.customer_name,
      phone: order.phone,
      email: order.email,
      deliveryAddress: order.delivery_address,
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      productSubtotal: Number(order.product_subtotal),
      deliveryCharge: Number(order.delivery_charge) + Number(order.extra_delivery_charge || 0),
      specialInstructions: order.special_instructions,
      items: (items || []).map(i => ({ code: i.product_code_snapshot, name: i.product_name_snapshot, qty: i.quantity, price: Number(i.unit_price_snapshot) })),
    },
  });
}
