"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Customer, DemoOrder } from "@/lib/types";

const PAGE_SIZE=10;
export default function CustomerSearch({ customers, orders }: { customers: Customer[]; orders: DemoOrder[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [page,setPage]=useState(1);
  const list = useMemo(() => customers.filter(c => {
    const customerOrders = orders.filter(o => c.orderIds.includes(o.id));
    const hay = [c.id, c.name, c.phone, c.email, c.instagram, c.cardId, ...c.orderIds].filter(Boolean).join(" ").toLowerCase();
    if (!hay.includes(q.toLowerCase())) return false;
    if (filter === "active-card") return c.stickerProgress > 0 && c.stickerProgress < (c.cardSize||6);
    if (filter === "reward") return c.stickerProgress >= (c.cardSize||6);
    if (filter === "website") return customerOrders.some(o => o.source === "WEB");
    if (filter === "instagram") return customerOrders.some(o => o.source === "IG");
    if (filter === "facebook") return customerOrders.some(o => o.source === "FB");
    if (filter === "university") return customerOrders.some(o => o.source === "UNI");
    return true;
  }), [q, filter, customers, orders]);
  const pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));
  const safePage=Math.min(page,pages);
  const visible=list.slice((safePage-1)*PAGE_SIZE,safePage*PAGE_SIZE);
  function reset(){setPage(1)}

  return <><div className="customer-tools"><input value={q} onChange={e => {setQ(e.target.value);reset()}} placeholder="Search name, phone, Whimsy Card ID, order no., email, Instagram…" /><select value={filter} onChange={e => {setFilter(e.target.value);reset()}}><option value="all">All Customers</option><option value="website">Website</option><option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="university">University</option><option value="active-card">Sticker Card Active</option><option value="reward">Reward Due</option></select></div><div className="work-table bounded-list-scroll customer-list-scroll"><div className="tr th"><span>Customer</span><span>Phone</span><span>Whimsy Card</span><span>Progress</span><span>Orders</span></div>{visible.map(c => <Link href={`/workshop/customers/${c.id}`} className="tr" key={c.id}><span><b>{c.name}</b><small>{c.email || c.instagram || "No email / Instagram"}</small></span><span>{c.phone || "—"}</span><span>{c.cardId || "—"}</span><span>{c.stickerProgress}/{c.cardSize||6}</span><span>{c.orderIds.length}</span></Link>)}</div>{pages>1&&<nav className="pagination client-pagination"><span>Showing {(safePage-1)*PAGE_SIZE+1}–{Math.min(safePage*PAGE_SIZE,list.length)} of {list.length}</span><div><button disabled={safePage===1} onClick={()=>setPage(p=>Math.max(1,p-1))}>← Previous</button>{Array.from({length:pages},(_,i)=>i+1).map(n=><button key={n} className={n===safePage?"active":""} onClick={()=>setPage(n)}>{n}</button>)}<button disabled={safePage===pages} onClick={()=>setPage(p=>Math.min(pages,p+1))}>Next →</button></div></nav>}</>;
}
