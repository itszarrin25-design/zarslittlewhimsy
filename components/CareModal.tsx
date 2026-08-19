"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { HeadingDoodle } from "./HeadingDoodle";

export default function CareModal({buttonClass="nav-link",label="Care",onOpen}:{buttonClass?:string;label?:string;onOpen?:()=>void}){
  const [open,setOpen]=useState(false);
  const [mounted,setMounted]=useState(false);
  useEffect(()=>setMounted(true),[]);
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==="Escape")setOpen(false)};window.addEventListener("keydown",f);return()=>window.removeEventListener("keydown",f)},[]);
  useEffect(()=>{document.body.classList.toggle("modal-open",open);return()=>document.body.classList.remove("modal-open")},[open]);
  const modal=open&&mounted?createPortal(
    <div className="modal-backdrop" onMouseDown={e=>{if(e.currentTarget===e.target)setOpen(false)}}>
      <section className="care-modal" role="dialog" aria-modal="true" aria-label="Clay care">
        <button className="modal-close" onClick={()=>setOpen(false)} aria-label="Close">×</button>
        <div className="title-with-doodle"><HeadingDoodle kind="mushroom"/><div><span className="eyebrow">Clay Care</span><h2>A little care for your little whimsy</h2></div></div>
        <div className="care-list"><p><b>💧 Keep dry</b><span>Please don’t wash or soak.</span></p><p><b>🌿 Wipe gently</b><span>Use a soft, dry cloth when needed.</span></p><p><b>🤍 Handle softly</b><span>Handmade pieces appreciate gentle handling.</span></p><p><b>🍄 Store somewhere dry</b><span>A little gentleness goes a long way.</span></p></div>
        <div className="modal-doodle-row">✦ &nbsp; 🌼 &nbsp; ✧ &nbsp; 🍄 &nbsp; ✦</div>
      </section>
    </div>,document.body):null;
  return <><button className={`${buttonClass}${open?" active":""}`} onClick={()=>{onOpen?.();setOpen(true)}}>{label}</button>{modal}</>;
}
