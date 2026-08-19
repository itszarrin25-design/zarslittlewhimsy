"use client";

import { useState } from "react";
import { demoOrders, demoProducts } from "@/lib/demo-data";
import { money, orderStatusMeta } from "@/lib/format";

type SafeResult = {
  orderNumber: string;
  status: keyof typeof orderStatusMeta;
  shippingMode: "together" | "separate";
  containsPreorder?: boolean;
  courierName?: string | null;
  courierTrackingNumber?: string | null;
};
type DetailResult = {
  customerName: string;
  phone: string;
  email?: string | null;
  deliveryAddress?: string | null;
  paymentMethod: string;
  paymentStatus: string;
  productSubtotal: number;
  deliveryCharge: number;
  specialInstructions?: string | null;
  items: { code: string; name: string; qty: number; price: number }[];
};

export default function TrackOrderForm({ initial = "" }: { initial?: string }) {
  const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL;
  const [order, setOrder] = useState(initial);
  const [phone, setPhone] = useState("");
  const [safe, setSafe] = useState<SafeResult | null>(null);
  const [details, setDetails] = useState<DetailResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookup(withPhone = false) {
    setError("");
    setLoading(true);
    setDetails(null);
    const normalized = order.trim().toUpperCase();

    if (isDemo) {
      const found = demoOrders.find(o => o.id.toUpperCase() === normalized);
      if (!found) {
        setSafe(null);
        setError("That Whimsy No. could not be found. Try WEB-0001, WEB-0002, WEB-0003 or WEB-0004 in Demo Mode.");
        setLoading(false);
        return;
      }
      setSafe({ orderNumber: found.id, status: found.status, shippingMode: found.shippingMode, containsPreorder: found.containsPreorder });
      if (withPhone) {
        if (phone.replace(/\s/g, "") !== found.phone.replace(/\s/g, "")) setError("That phone number does not match this order.");
        else setDetails({
          customerName: found.customerName,
          phone: found.phone,
          email: found.email,
          deliveryAddress: found.address,
          paymentMethod: found.paymentMethod,
          paymentStatus: found.paymentStatus,
          productSubtotal: found.items.reduce((s, i) => s + i.price * i.qty, 0),
          deliveryCharge: found.deliveryCharge + (found.extraDeliveryCharge || 0),
          items: found.items.map(i => ({ code: i.code, name: i.name, qty: i.qty, price: i.price })),
        });
      }
      setLoading(false);
      return;
    }

    try {
      const qs = new URLSearchParams({ order: normalized });
      if (withPhone) qs.set("phone", phone);
      const response = await fetch(`/api/track?${qs}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not track this order.");
      setSafe(data.safe);
      if (withPhone) {
        if (!data.verified) setError("That phone number does not match this order.");
        else setDetails(data.details);
      }
    } catch (err) {
      setSafe(null);
      setError(err instanceof Error ? err.message : "Could not track this order.");
    } finally { setLoading(false); }
  }

  const demoOrder = isDemo && safe ? demoOrders.find(o => o.id === safe.orderNumber) : null;
  const hasPreorder = safe?.containsPreorder ?? (demoOrder ? demoOrder.items.some(i => demoProducts.find(p => p.id === i.productId)?.status === "preorder") : false);
  const timeline = hasPreorder ? ["received", "confirmed", "production", "ready_ship", "shipped", "delivered"] as const : ["received", "confirmed", "ready_ship", "shipped", "delivered"] as const;
  const orderProgress = ["received", "confirmed", "production", "ready", "packed", "ready_ship", "shipped", "delivered"];

  return (
    <div className="track-card">
      <label>Whimsy No.<input value={order} onChange={e => setOrder(e.target.value)} placeholder="e.g. WEB-0042" /></label>
      <button className="button primary" onClick={() => lookup(false)} disabled={loading || !order.trim()}>{loading ? "Looking…" : "Track Order"}</button>
      {error && !safe && <p className="error-text">{error}</p>}

      {safe && <div className="track-result">
        <span className="status-chip large"><b>{orderStatusMeta[safe.status].label}</b><small>{orderStatusMeta[safe.status].sub}</small></span>
        <p><b>{safe.orderNumber}</b> · Shipping: {safe.shippingMode === "together" ? "Together" : "Separate parcels"}</p>
        <div className="order-timeline">
          {timeline.map(step => {
            const current = orderProgress.indexOf(safe.status);
            const pos = orderProgress.indexOf(step);
            return <span key={step} className={current >= pos ? "done" : ""}>{current >= pos ? "✓" : "○"} {orderStatusMeta[step].label}</span>;
          })}
        </div>
        {safe.courierTrackingNumber && <p><b>Courier tracking:</b> {safe.courierName ? `${safe.courierName} · ` : ""}{safe.courierTrackingNumber}</p>}

        <div className="guest-detail-unlock">
          <h3>Want to see the full order details?</h3>
          <p>Add the phone number used for this order. This is optional — your Whimsy No. alone is enough to see the status above.</p>
          <div className="unlock-row"><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone number" /><button className="button secondary" type="button" onClick={() => lookup(true)}>View My Order Details</button></div>
          {error && <small className="error-text">{error}</small>}
        </div>

        {details && <div className="verified-order-details">
          <h3>Order details</h3>
          {details.items.map(i => <div className="order-line" key={i.code}><span><b>{i.name}</b><small>{i.code} · Qty {i.qty}</small></span><b>{money(i.price * i.qty)}</b></div>)}
          <p><b>Product subtotal:</b> {money(details.productSubtotal)}</p>
          <p><b>Delivery:</b> {money(details.deliveryCharge)}</p>
          <p><b>Payment:</b> {details.paymentMethod} — {details.paymentStatus === "verification" ? "Verification Pending" : details.paymentStatus}</p>
          <p><b>Phone:</b> {details.phone}</p>
          <p><b>Delivery address:</b> {details.deliveryAddress || "—"}</p>
        </div>}
      </div>}
    </div>
  );
}
