"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { PackagingSupply, Product, ProductStatus } from "@/lib/types";
import { money, productStatusMeta } from "@/lib/format";
import { calculatePerPiecePackagingCost } from "@/lib/costing";

const PAGE_SIZE = 10;

export default function ProductTableClient({ initial, supplies = [] }: { initial: Product[]; supplies?: PackagingSupply[] }) {
  const [products, setProducts] = useState(initial);
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);
  const live = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
  const pages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const visible = useMemo(() => products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [products, page]);
  const sharedPackaging = calculatePerPiecePackagingCost(supplies);

  async function changeStatus(product: Product, status: ProductStatus) {
    const previous = product.status;
    setProducts(s => s.map(x => x.id === product.id ? { ...x, status } : x));
    if (!live) { setMessage(`Demo: ${product.name} is now ${productStatusMeta[status].label}.`); return; }
    const response = await fetch(`/api/workshop/products/${product.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
    const data = await response.json();
    if (!response.ok) {
      setProducts(s => s.map(x => x.id === product.id ? { ...x, status: previous } : x));
      setMessage(data.error || "Could not update the product status.");
    } else setMessage(`${product.name} is now ${productStatusMeta[status].label}.`);
  }

  return <>
    {message && <p className="soft-note">{message}</p>}
    <div className="work-table product-admin-table bounded-list-scroll">
      <div className="tr th"><span>Product</span><span>Code</span><span>Status</span><span>Price</span><span>Estimated Total Cost / Piece</span></div>
      {visible.map(p => {
        const makingCost = p.costBreakdown?.filter(x => x.kind !== "pricing_overhead").reduce((s, x) => s + x.amount, 0) || 0;
        const totalCost = makingCost + sharedPackaging;
        return <div className="tr" key={p.id}>
          <Link href={`/workshop/products/${p.id}`} className="admin-product-cell">
            <span className="admin-product-thumb"><Image src={p.image || "/products/mushroom.svg"} alt="" width={58} height={58}/></span>
            <span><b>{p.name}</b><small>Open cost & pricing →</small></span>
          </Link>
          <span>{p.code}</span>
          <span><select value={p.status} onChange={e => changeStatus(p, e.target.value as ProductStatus)}>{Object.entries(productStatusMeta).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></span>
          <span>{money(p.price)}</span>
          <span title={`Making: ${money(makingCost)} + standard per-piece packaging: ${money(sharedPackaging)}`}>{money(totalCost)}</span>
        </div>;
      })}
    </div>
    {pages > 1 && <nav className="pagination client-pagination"><span>Showing {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,products.length)} of {products.length}</span><div><button disabled={page===1} onClick={()=>setPage(p=>Math.max(1,p-1))}>← Previous</button>{Array.from({length:pages},(_,i)=>i+1).map(n=><button key={n} className={n===page?"active":""} onClick={()=>setPage(n)}>{n}</button>)}<button disabled={page===pages} onClick={()=>setPage(p=>Math.min(pages,p+1))}>Next →</button></div></nav>}
  </>;
}
