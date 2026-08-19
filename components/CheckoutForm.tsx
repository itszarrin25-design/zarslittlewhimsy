"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Product } from "@/lib/types";
import { useBasket } from "./basket/BasketProvider";
import { money } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";
import { createClient } from "@/lib/supabase/browser";

type Profile = { name: string; phone: string; email: string; address: string };
const blankProfile: Profile = { name: "", phone: "", email: "", address: "" };
const demoProfile: Profile = { name: "Nabila Rahman", phone: "01711112222", email: "nabila@example.com", address: "Dhanmondi, Dhaka" };

export default function CheckoutForm() {
  const basket = useBasket();
  const searchParams = useSearchParams();
  const [buyNowItem, setBuyNowItem] = useState<{product:Product;qty:number}|null>(null);
  const [zone, setZone] = useState<"inside" | "outside">("inside");
  const [separate, setSeparate] = useState(false);
  const [payment, setPayment] = useState<"COD" | "bKash">("COD");
  const [done, setDone] = useState(false);
  const [canSave, setCanSave] = useState(false);
  const [save, setSave] = useState(false);
  const [profile, setProfile] = useState<Profile>(blankProfile);
  const [orderNo, setOrderNo] = useState("WEB-0099");
  const [error, setError] = useState("");

  useEffect(() => {
    if (searchParams.get("buyNow") !== "1") { setBuyNowItem(null); return; }
    try { const raw = sessionStorage.getItem("zlw-buy-now"); if (raw) setBuyNowItem(JSON.parse(raw)); } catch {}
  }, [searchParams]);

  useEffect(() => {
    void (async () => {
      const supabase = createClient();
      let logged = false;
      if (!supabase) {
        const raw = localStorage.getItem("zlw-demo-logged-in");
        logged = raw === null ? true : raw === "true";
      } else {
        const { data } = await supabase.auth.getSession();
        logged = !!data.session;
      }
      setCanSave(logged);
      setSave(logged);
      if (!logged) {
        setProfile(blankProfile);
        return;
      }
      if (supabase) {
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data: saved } = await supabase.from("profiles").select("full_name,phone,default_address,email").eq("id", auth.user.id).maybeSingle();
          setProfile({
            name: saved?.full_name || "",
            phone: saved?.phone || "",
            email: saved?.email || auth.user.email || "",
            address: saved?.default_address || "",
          });
          return;
        }
      }
      try {
        const raw = localStorage.getItem("zlw-account-profile");
        if (raw) setProfile({ ...demoProfile, ...JSON.parse(raw) });
        else setProfile(demoProfile);
      } catch { setProfile(demoProfile); }
    })();
  }, []);

  const checkoutItems = buyNowItem ? [buyNowItem] : basket.items;
  const subtotal = checkoutItems.reduce((s, i) => s + i.product.price * i.qty, 0);
  const hasAvailable = checkoutItems.some(i => i.product.status === "available");
  const hasPreorder = checkoutItems.some(i => i.product.status === "preorder");
  const mixed = hasAvailable && hasPreorder;
  const baseDelivery = zone === "inside" ? siteConfig.delivery.insideDhaka : siteConfig.delivery.outsideDhaka;
  const delivery = baseDelivery + (separate && mixed ? baseDelivery : 0);
  const total = subtotal + delivery;
  const hasItems = checkoutItems.length > 0;
  const summary = useMemo(() => checkoutItems.map(i => `${i.product.name}${i.product.selectedColor ? ` · ${i.product.selectedColor}` : ""} ×${i.qty}`), [checkoutItems]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const formData = new FormData(e.currentTarget);

    if (canSave && save) {
      try { localStorage.setItem("zlw-account-profile", JSON.stringify(profile)); } catch {}
    }

    const supabase = createClient();
    if (canSave && save && supabase) {
      const { data } = await supabase.auth.getUser();
      if (data.user) await supabase.from("profiles").update({ full_name: profile.name, phone: profile.phone, default_address: profile.address }).eq("id", data.user.id);
    }
    if (supabase) {
      try {
        const response = await fetch("/api/orders", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            customer: profile,
            zone,
            shippingMode: separate && mixed ? "separate" : "together",
            paymentMethod: payment,
            bkashSenderNumber: payment === "bKash" ? String(formData.get("bkashSenderNumber") || "") : undefined,
            bkashTransactionId: payment === "bKash" ? String(formData.get("bkashTransactionId") || "") : undefined,
            items: checkoutItems.map(i => ({ productId: i.product.id, qty: i.qty, selectedColor: i.product.selectedColor })),
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not place the order.");
        setOrderNo(data.orderNumber);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not place the order.");
        return;
      }
    }

    setDone(true);
    if (buyNowItem) { try { sessionStorage.removeItem("zlw-buy-now"); } catch {} setBuyNowItem(null); } else basket.clear();
  }

  return (
    <>
      <form className="checkout-layout" onSubmit={submit}>
        <div className="checkout-main">
          <section className="form-card">
            <h2>Delivery details</h2>
            <div className="form-grid two">
              <label>Name<input required value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} /></label>
              <label>Phone number<input required value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} /></label>
              <label>Email <small>(optional)</small><input type="email" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })} /></label>
              <label>Delivery area<select value={zone} onChange={e => setZone(e.target.value as "inside" | "outside")}><option value="inside">Inside Dhaka — TK 70</option><option value="outside">Outside Dhaka — TK 120</option></select></label>
              <label className="span-two">Full delivery address<textarea required rows={3} value={profile.address} onChange={e => setProfile({ ...profile, address: e.target.value })} /></label>
            </div>
            {canSave && <label className="check-row"><input type="checkbox" checked={save} onChange={e => setSave(e.target.checked)} /><span>Save these delivery details to My Account</span></label>}
          </section>

          <section className="form-card">
            <h2>Shipping preference</h2>
            <label className="radio-row"><input type="radio" checked={!separate} onChange={() => setSeparate(false)} /><span><b>Ship everything together</b><small>Default. If your basket includes a pre-order item, the parcel waits until everything is ready.</small></span></label>
            {mixed && <label className="radio-row"><input type="radio" checked={separate} onChange={() => setSeparate(true)} /><span><b>Ship available and pre-order items separately</b><small>An additional delivery charge applies for the second parcel. The order still keeps one Whimsy No.</small></span></label>}
            {!mixed && <p className="soft-note">Everything in this basket can follow one delivery schedule, so one shipment is enough.</p>}
          </section>

          <section className="form-card">
            <h2>Payment</h2>
            <div className="choice-grid compact">
              <label className={payment === "COD" ? "choice-card selected" : "choice-card"}><input type="radio" checked={payment === "COD"} onChange={() => setPayment("COD")} />Cash on Delivery</label>
              <label className={payment === "bKash" ? "choice-card selected" : "choice-card"}><input type="radio" checked={payment === "bKash"} onChange={() => setPayment("bKash")} />bKash</label>
            </div>
            {payment === "bKash" && <div className="form-grid two bkash-fields"><label>Sender number<input name="bkashSenderNumber" required placeholder="01XXXXXXXXX" /></label><label>Transaction ID<input name="bkashTransactionId" required placeholder="e.g. A1B2C3D4" /></label><p className="span-two soft-note">Your bKash payment will be marked <b>Verification Pending</b> until Zar confirms it.</p></div>}
          </section>
        </div>

        <aside className="checkout-summary">
          <span className="eyebrow">Your order</span>
          {hasItems ? summary.map((x, i) => <p key={i}>{x}</p>) : <p>Add something from the shop to begin.</p>}
          <hr />
          <div><span>Product subtotal</span><b>{money(subtotal)}</b></div>
          <div><span>Delivery</span><b>{money(delivery)}</b></div>
          {separate && mixed && <small>Includes an additional {money(baseDelivery)} for the second shipment.</small>}
          <div className="summary-total"><span>Total</span><b>{money(total)}</b></div>
          {error && <p className="error-text">{error}</p>}
          <button className="button primary wide" type="submit" disabled={!hasItems}>Confirm My Order</button>
        </aside>
      </form>

      {done && <div className="modal-backdrop"><section className="confirmation-pop" role="dialog" aria-modal="true" aria-label="Order confirmation"><div className="parcel-animation"><span>✦</span><div>📦</div><span>✧</span></div><span className="eyebrow">Order confirmed</span><h2>Your little order is in!</h2><p className="whimsy-number">Whimsy No. <b>{orderNo}</b></p><p>Please save or screenshot this number. You can use it anytime to track your order.</p><div className="button-row"><a href={`/track?order=${orderNo}`} className="button primary">Track My Order</a><a href="/shop" className="button secondary">Continue Shopping</a></div></section></div>}
    </>
  );
}
