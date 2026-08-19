import Link from "next/link";
import HistoryBackButton from "@/components/HistoryBackButton";
import { notFound } from "next/navigation";
import PublicShell from "@/components/PublicShell";
import { HeadingDoodle } from "@/components/HeadingDoodle";
import { getCurrentAccountOrder } from "@/lib/server/live-data";
import { money, orderStatusMeta } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

const progressOrder: OrderStatus[] = ["received", "confirmed", "production", "ready", "packed", "ready_ship", "shipped", "delivered"];

export default async function AccountOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getCurrentAccountOrder(id.toUpperCase());
  if (!order) notFound();

  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const delivery = order.deliveryCharge + (order.extraDeliveryCharge || 0);
  const total = subtotal + delivery;
  const currentIndex = order.status === "cancelled" ? -1 : progressOrder.indexOf(order.status);
  const isPreorderLike = order.containsPreorder ?? order.status === "production";
  const timeline: OrderStatus[] = isPreorderLike
    ? ["received", "confirmed", "production", "ready_ship", "shipped", "delivered"]
    : ["received", "confirmed", "ready_ship", "shipped", "delivered"];

  return (
    <PublicShell>
      <section className="page-hero compact">
        <div className="title-with-doodle">
          <HeadingDoodle kind="parcel" />
          <div><span className="eyebrow">My Orders</span><h1>{order.id}</h1></div>
        </div>
      </section>
      <section className="shell section account-order-detail">
        <HistoryBackButton fallback="/account" className="text-link">← Back</HistoryBackButton>
        <div className="account-order-head">
          <div>
            <span className="status-chip large"><b>{orderStatusMeta[order.status].label}</b><small>{orderStatusMeta[order.status].sub}</small></span>
            <p>{order.date} · {order.items.reduce((sum, item) => sum + item.qty, 0)} item{order.items.reduce((sum, item) => sum + item.qty, 0) === 1 ? "" : "s"}</p>
          </div>
          <strong className="account-order-total">{money(total)}</strong>
        </div>

        {order.status === "cancelled" ? (
          <div className="soft-note order-cancel-note">This order was cancelled.</div>
        ) : (
          <div className="order-timeline account-order-timeline">
            {timeline.map(step => {
              const position = progressOrder.indexOf(step);
              return <span key={step} className={currentIndex >= position ? "done" : ""}>{currentIndex >= position ? "✓" : "○"} {orderStatusMeta[step].label}</span>;
            })}
          </div>
        )}

        <div className="account-order-grid">
          <section className="account-section">
            <h2>Items</h2>
            {order.items.map((item, index) => (
              <div className="order-line" key={`${item.code}-${index}`}>
                <span><b>{item.name}</b><small>{item.code} · Qty {item.qty}</small></span>
                <b>{money(item.price * item.qty)}</b>
              </div>
            ))}
            <div className="order-summary-lines">
              <p><span>Product subtotal</span><b>{money(subtotal)}</b></p>
              <p><span>Delivery{order.shippingMode === "separate" ? " (separate parcels)" : ""}</span><b>{money(delivery)}</b></p>
              <p className="total"><span>Total</span><b>{money(total)}</b></p>
            </div>
          </section>

          <section className="account-section">
            <h2>Order details</h2>
            <p><b>Payment:</b> {order.paymentMethod} — {order.paymentStatus === "verification" ? "Verification Pending" : order.paymentStatus === "paid" ? "Paid" : "Unpaid"}</p>
            <p><b>Shipping:</b> {order.shippingMode === "together" ? "Ship everything together" : "Separate parcels"}</p>
            {order.phone && <p><b>Phone:</b> {order.phone}</p>}
            {order.address && <p><b>Delivery address:</b> {order.address}</p>}
            {order.trackingNumber && <p><b>Courier tracking:</b> {order.courierName ? `${order.courierName} · ` : ""}{order.trackingNumber}</p>}
            {order.shippingMode === "together" && order.status !== "delivered" && <p className="soft-note">If this order contains a pre-order item, the parcel will be sent when everything is ready.</p>}
          </section>
        </div>
      </section>
    </PublicShell>
  );
}
