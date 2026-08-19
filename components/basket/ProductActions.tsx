"use client";
import {useEffect,useMemo,useState} from "react";
import {useRouter} from "next/navigation";
import type {Product,ProductVariant} from "@/lib/types";
import {useBasket} from "./BasketProvider";

export default function ProductActions({product}:{product:Product}){
  const basket=useBasket(); const router=useRouter(); const variants=product.variants||[];
  const first=useMemo(()=>variants.find(v=>v.active!==false&&v.stock!==0)||variants[0],[variants]);
  const[qty,setQty]=useState(1); const[color,setColor]=useState(first?.color||product.colors?.[0]||"");
  const variant:ProductVariant|undefined=variants.find(v=>v.color===color);
  const stock=variant?variant.stock:(product.stock??null); const disabled=product.status==="soldout"||stock===0; const max=stock==null?99:Math.max(0,stock);
  useEffect(()=>{if(color)window.dispatchEvent(new CustomEvent("zlw-product-color",{detail:color}))},[color]);
  useEffect(()=>{const onGallery=(event:Event)=>{const next=String((event as CustomEvent<string>).detail||"");const v=variants.find(x=>x.color.toLowerCase()===next.toLowerCase());if(v&&v.stock!==0){setColor(v.color);setQty(1)}};window.addEventListener("zlw-gallery-color",onGallery as EventListener);return()=>window.removeEventListener("zlw-gallery-color",onGallery as EventListener)},[variants]);
  useEffect(()=>{if(max>0)setQty(q=>Math.min(Math.max(1,q),max))},[max]);
  const variantImages=variant?.images?.length?variant.images:(variant?.mainImage?[variant.mainImage]:undefined);
  const chosen:Product={...product,selectedColor:color||undefined,image:variant?.mainImage||variantImages?.[0]||product.image,images:variantImages||product.images};
  function chooseColor(next:string){const v=variants.find(x=>x.color===next);if(v?.stock===0)return;setColor(next);setQty(1)}
  function buyNow(){try{sessionStorage.setItem("zlw-buy-now",JSON.stringify({product:chosen,qty}))}catch{}router.push("/checkout?buyNow=1")}
  return <div className="product-buy-panel">
    {(variants.length||product.colors?.length)?<div className="product-option"><b>Color</b><div className="color-pills">{(variants.length?variants.map(v=>v.color):(product.colors||[])).map(c=>{const v=variants.find(x=>x.color===c);const sold=v?.stock===0;return <button type="button" key={c} disabled={sold} title={sold?`${c} is sold out`:undefined} onClick={()=>chooseColor(c)} className={`${color===c?"active":""}${sold?" soldout":""}`.trim()}>{c}{sold&&<small>Sold out</small>}</button>})}</div></div>:null}
    <div className="product-option quantity-row"><b>Quantity</b><div className="qty-stepper"><button type="button" disabled={qty<=1} onClick={()=>setQty(q=>Math.max(1,q-1))}>−</button><span>{qty}</span><button type="button" disabled={disabled||qty>=max} onClick={()=>setQty(q=>Math.min(max,q+1))}>+</button></div>{stock!=null&&stock>0&&<small>{stock} available in {color||"this option"}</small>}</div>
    <div className="product-actions"><button className="button primary" disabled={disabled} onClick={buyNow}>Buy Now</button><button className="button secondary" disabled={disabled} onClick={()=>basket.add(chosen,qty)}>Add to My Basket</button></div>
  </div>
}
