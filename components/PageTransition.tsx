"use client";
import {useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {usePathname,useRouter} from "next/navigation";

type Kind="portal"|"shop"|"story"|"cozy"|"basket"|"trail"|"home";
function theme(path:string):Kind{if(path.startsWith("/custom"))return"portal";if(path.startsWith("/shop"))return"shop";if(path.startsWith("/about"))return"story";if(path.startsWith("/account"))return"cozy";if(path.startsWith("/basket")||path.startsWith("/checkout"))return"basket";if(path.startsWith("/track"))return"trail";return"home"}
const motifs:Record<Kind,string[]>={
 portal:["🌙","🔮","🧪","🌸","🪄","💜","☾","🔮","🧪","🌸","🪄"],
 shop:["🍄","🌿","🌼","🐌","🧺","🍃","🍄","🌿","🌼","🐌","🧺"],
 story:["🌸","🌿","🍃","🌼","📖","🌷","🌸","🌿","🍃","🌼"],
 cozy:["🍃","🕯️","🔑","🌸","🏡","🌿","🍃","🕯️","🔑","🌸"],
 basket:["🎀","📦","💗","🍬","🌸","🎀","📦","💗","🍬","🌸"],
 trail:["📦","🐾","🍃","🎀","🌼","📦","🐾","🍃","🎀","🌼"],
 home:["🍄","🌿","🌸","🐌","🕯️","🍃","🍄","🌿","🌸","🐌"]
};
function rand(seed:number){const x=Math.sin(seed*12.9898+78.233)*43758.5453;return x-Math.floor(x)}

export default function PageTransition(){
 const pathname=usePathname(),router=useRouter();const first=useRef(true),clickNav=useRef(false),hideTimer=useRef<ReturnType<typeof setTimeout>|null>(null),navTimer=useRef<ReturnType<typeof setTimeout>|null>(null);const[show,setShow]=useState(false),[kind,setKind]=useState<Kind>("home"),[seed,setSeed]=useState(1);
 const particles=useMemo(()=>Array.from({length:44},(_,i)=>{const icons=motifs[kind],icon=icons[i%icons.length],base=seed+i*37+(kind.charCodeAt(0)||1)*53,x=-2+rand(base)*104,delay=rand(base+2)*.56,duration=1.18+rand(base+4)*.7,drift=-145+rand(base+6)*290,scale=.68+rand(base+8)*.62,rotate=-95+rand(base+10)*190,start=-24-rand(base+11)*32,sway=-34+rand(base+13)*68;return{icon,style:{"--x":`${x.toFixed(2)}%`,"--delay":`${delay.toFixed(3)}s`,"--duration":`${duration.toFixed(3)}s`,"--drift":`${drift.toFixed(1)}px`,"--scale":scale.toFixed(2),"--rotate":`${rotate.toFixed(1)}deg`,"--start":`${start.toFixed(1)}vh`,"--sway":`${sway.toFixed(1)}px`} as CSSProperties}}),[kind,seed]);
 function play(nextPath:string){if(nextPath.startsWith("/workshop"))return;const nextKind=theme(nextPath);setShow(false);setKind(nextKind);setSeed(Date.now()%1000000);requestAnimationFrame(()=>requestAnimationFrame(()=>setShow(true)));if(hideTimer.current)clearTimeout(hideTimer.current);hideTimer.current=setTimeout(()=>setShow(false),2200)}
 useEffect(()=>{const onClick=(event:MouseEvent)=>{if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const a=(event.target as HTMLElement|null)?.closest("a") as HTMLAnchorElement|null;if(!a||a.target==="_blank"||a.hasAttribute("download"))return;let url:URL;try{url=new URL(a.href,location.href)}catch{return}if(url.origin!==location.origin||url.pathname===pathname||url.pathname.startsWith("/workshop")||(url.hash&&url.pathname===pathname))return;event.preventDefault();clickNav.current=true;play(url.pathname);if(navTimer.current)clearTimeout(navTimer.current);navTimer.current=setTimeout(()=>router.push(`${url.pathname}${url.search}${url.hash}`),760)};document.addEventListener("click",onClick,true);return()=>document.removeEventListener("click",onClick,true)},[pathname,router]);
 useEffect(()=>{if(pathname.startsWith("/workshop")){setShow(false);return}if(first.current){first.current=false;return}if(clickNav.current){clickNav.current=false;return}play(pathname)},[pathname]);
 useEffect(()=>()=>{if(hideTimer.current)clearTimeout(hideTimer.current);if(navTimer.current)clearTimeout(navTimer.current)},[]);
 return <div key={`${kind}-${seed}`} className={`scene-transition ${show?"show":""} ${kind}`} aria-hidden="true"><div className="scene-wash"/>{particles.map((p,i)=><span key={`${seed}-${i}`} style={p.style}>{p.icon}</span>)}</div>;
}
