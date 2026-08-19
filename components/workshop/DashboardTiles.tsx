import Link from "next/link";

export default function DashboardTiles({
  attention,
  bkash,
  customOpen,
  unread
}:{
  attention:number;
  bkash:number;
  customOpen:number;
  unread:number;
}){
  return <div className="dashboard-tiles">
    <Link href="/workshop/orders?filter=attention" className="metric-card link-card dashboard-attention-tile">
      <span className="dashboard-tile-sticker" aria-hidden="true">📦</span>
      <span>Orders Needing Attention</span>
      <strong>{attention}</strong>
      <small>Open filtered orders →</small>
    </Link>

    <Link href="/workshop/orders?filter=bkash" className="metric-card link-card dashboard-bkash-tile">
      <span className="dashboard-tile-sticker" aria-hidden="true">✦</span>
      <span>bKash to Verify</span>
      <strong>{bkash}</strong>
      <small>Review pending payment →</small>
    </Link>

    <Link href="/workshop/custom-requests?filter=open" className="metric-card link-card dashboard-custom-tile">
      <span className="dashboard-tile-sticker" aria-hidden="true">☾</span>
      <span>Custom Requests Open</span>
      <strong>{customOpen}</strong>
      <small>Open requests →</small>
    </Link>

    <Link href="/workshop/messages" className="metric-card link-card dashboard-message-tile">
      <span className="dashboard-tile-sticker" aria-hidden="true">💌</span>
      <span>Unread Messages</span>
      <strong>{unread}</strong>
      <small>Go to conversations →</small>
    </Link>
  </div>;
}
