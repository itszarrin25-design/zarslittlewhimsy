"use client";

import Image from "next/image";
import {useEffect,useMemo,useRef,useState} from "react";
import type {ProductVariant} from "@/lib/types";

type GalleryItem={src:string;color?:string;general?:boolean};
const THUMBS=3;

export default function ProductGallery({
  images,
  name,
  variants=[]
}:{
  images:string[];
  name:string;
  variants?:ProductVariant[];
}){
  const items=useMemo<GalleryItem[]>(()=>{
    const out:GalleryItem[]=[];
    const bySrc=new Map<string,GalleryItem>();

    for(const src of images||[]){
      if(src&&!bySrc.has(src)){
        const item={src,general:true};
        bySrc.set(src,item);
        out.push(item);
      }
    }

    for(const v of variants){
      for(const src of (v.images?.length?v.images:(v.mainImage?[v.mainImage]:[]))){
        if(!src)continue;
        const existing=bySrc.get(src);
        if(existing){
          existing.color=v.color;
          existing.general=false;
          continue;
        }
        const item={src,color:v.color};
        bySrc.set(src,item);
        out.push(item);
      }
    }

    return out.length?out:[{src:"/products/mushroom.svg",general:true}];
  },[images,variants]);

  const firstColor=useMemo(
    ()=>variants.find(v=>v.active!==false&&v.stock!==0)||variants[0],
    [variants]
  );
  const firstIndex=useMemo(
    ()=>Math.max(0,items.findIndex(x=>x.color===firstColor?.color)),
    [items,firstColor]
  );

  const[index,setIndex]=useState(firstIndex);
  const[thumbStart,setThumbStart]=useState(0);
  const suppressColorEvent=useRef(false);

  useEffect(()=>{
    setIndex(firstIndex);
    setThumbStart(Math.max(0,Math.min(firstIndex,Math.max(0,items.length-THUMBS))));
  },[firstIndex,items.length]);

  function select(next:number,fromGallery=true){
    const safe=(next+items.length)%items.length;
    setIndex(safe);
    setThumbStart(current=>
      safe<current
        ? safe
        : safe>=current+THUMBS
          ? Math.min(Math.max(0,items.length-THUMBS),safe-THUMBS+1)
          : current
    );

    const item=items[safe];
    if(fromGallery&&item.color){
      suppressColorEvent.current=true;
      window.dispatchEvent(new CustomEvent("zlw-gallery-color",{detail:item.color}));
      queueMicrotask(()=>{suppressColorEvent.current=false});
    }
  }

  useEffect(()=>{
    const onColor=(event:Event)=>{
      if(suppressColorEvent.current)return;
      const color=String((event as CustomEvent<string>).detail||"");
      const next=items.findIndex(x=>x.color?.toLowerCase()===color.toLowerCase());
      if(next>=0)select(next,false);
    };

    window.addEventListener("zlw-product-color",onColor as EventListener);
    return()=>window.removeEventListener("zlw-product-color",onColor as EventListener);
  },[items]);

  const visible=items.slice(thumbStart,thumbStart+THUMBS);

  return <div className="product-gallery">
    <div className="product-photo">
      <Image
        src={items[index].src}
        alt={`${name} view ${index+1}`}
        width={560}
        height={560}
      />
      {items.length>1&&<>
        <button
          type="button"
          className="gallery-arrow prev"
          aria-label="Previous product photo"
          onClick={()=>select(index-1)}
        >‹</button>
        <button
          type="button"
          className="gallery-arrow next"
          aria-label="Next product photo"
          onClick={()=>select(index+1)}
        >›</button>
      </>}
      <span className="photo-sparkle one">✦</span>
      <span className="photo-sparkle two">✧</span>
    </div>

    {items.length>1&&
      <div className={`gallery-thumb-rail ${items.length>THUMBS?"has-thumb-arrows":"no-thumb-arrows"}`}>
        {items.length>THUMBS&&
          <button
            type="button"
            className="thumb-arrow"
            disabled={thumbStart===0}
            onClick={()=>setThumbStart(current=>Math.max(0,current-THUMBS))}
            aria-label="Earlier thumbnails"
          >‹</button>
        }

        <div className="gallery-thumbs compact-thumbs">
          {visible.map((item,j)=>{
            const i=thumbStart+j;
            return <button
              type="button"
              key={`${item.src}-${i}`}
              className={i===index?"active":""}
              onClick={()=>select(i)}
              aria-label={`Show product photo ${i+1}${item.color?` in ${item.color}`:""}`}
              title={item.color?item.color:"General / all colors"}
            >
              <Image src={item.src} alt="" width={112} height={112}/>
            </button>;
          })}
        </div>

        {items.length>THUMBS&&
          <button
            type="button"
            className="thumb-arrow"
            disabled={thumbStart+THUMBS>=items.length}
            onClick={()=>setThumbStart(current=>Math.min(Math.max(0,items.length-THUMBS),current+THUMBS))}
            aria-label="Later thumbnails"
          >›</button>
        }
      </div>
    }
  </div>;
}
