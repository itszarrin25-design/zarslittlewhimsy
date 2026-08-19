"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useBasket } from "./basket/BasketProvider";
import CareModal from "./CareModal";
import AdminWorkshopLink from "./AdminWorkshopLink";
import { createClient } from "@/lib/supabase/browser";

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteHeader() {
  const pathname = usePathname();
  const { count } = useBasket();
  const [loggedIn, setLoggedIn] = useState(false);
  const [drawer,setDrawer]=useState(false);

  useEffect(() => {
    let mounted = true;
    const supabase = createClient();
    const refresh = async () => {
      if (!supabase) {
        const raw = localStorage.getItem("zlw-demo-logged-in");
        if (mounted) setLoggedIn(raw === null ? true : raw === "true");
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (mounted) setLoggedIn(!!data.session);
    };
    void refresh();
    window.addEventListener("zlw-auth-change", refresh);
    const auth = supabase?.auth.onAuthStateChange((_event, session) => { if (mounted) setLoggedIn(!!session); });
    return () => { mounted = false; window.removeEventListener("zlw-auth-change", refresh); auth?.data.subscription.unsubscribe(); };
  }, []);
  useEffect(()=>{setDrawer(false)},[pathname]);
  useEffect(()=>{document.body.classList.toggle("mobile-nav-open",drawer);return()=>document.body.classList.remove("mobile-nav-open")},[drawer]);

  const close=()=>setDrawer(false);
  return <header className="site-header"><div className="header-inner">
    <button className="mobile-menu-button" type="button" aria-label="Open navigation" aria-expanded={drawer} onClick={()=>setDrawer(true)}><span/><span/><span/></button>
    <Link href="/" className="brand-lockup" onClick={close}>
      <span className="mini-logo"><Image src="/brand/mini-icon.png" alt="Zar’s Little Whimsy mini icon" width={58} height={58}/></span>
      <span className="brand-copy"><strong>Zar’s Little Whimsy</strong><small>tiny things, made with a little whimsy</small></span>
    </Link>
    <Link href="/basket" className="mobile-basket" aria-label={`My Basket, ${count} item${count===1?"":"s"}`}><span>♡</span><b>{count}</b></Link>
    <nav className="main-nav" aria-label="Main navigation">
      <Link href="/" className={active(pathname,"/")?"nav-link active":"nav-link"}>Home</Link>
      <Link href="/shop" className={active(pathname,"/shop")?"nav-link active":"nav-link"}>Whimsy Shop</Link>
      <Link href="/custom" className={active(pathname,"/custom")?"nav-link active":"nav-link"}>Custom Creations</Link>
      <CareModal buttonClass={pathname==="/care"?"nav-link active":"nav-link"}/>
      <Link href="/about" className={active(pathname,"/about")?"nav-link active":"nav-link"}>About</Link>
      {!loggedIn && <Link href="/track" className={active(pathname,"/track")?"nav-link active":"nav-link"}>Track Order</Link>}
      <Link href="/account" className={active(pathname,"/account")?"nav-link active":"nav-link"}>My Account</Link>
      <Link href="/basket" className={active(pathname,"/basket")||active(pathname,"/checkout")?"nav-link basket-link active":"nav-link basket-link"}>My Basket <span className="basket-count">{count}</span></Link>
      <AdminWorkshopLink/>
    </nav>
  </div>
  <div className={`mobile-nav-backdrop ${drawer?"open":""}`} onMouseDown={e=>{if(e.target===e.currentTarget)close()}} aria-hidden={!drawer}>
    <aside className={`mobile-nav-drawer ${drawer?"open":""}`} aria-label="Mobile navigation">
      <div className="mobile-drawer-head"><button type="button" onClick={close} aria-label="Close navigation">×</button><Link href="/" onClick={close}><Image src="/brand/mini-icon.png" alt="" width={46} height={46}/><strong>Zar’s Little Whimsy</strong></Link></div>
      <nav>
        <Link onClick={close} href="/" className={active(pathname,"/")?"active":""}>Home</Link>
        <Link onClick={close} href="/shop" className={active(pathname,"/shop")?"active":""}>Whimsy Shop <span>❀</span></Link>
        <Link onClick={close} href="/custom" className={active(pathname,"/custom")?"active":""}>Custom Creations <span>☾</span></Link>
        <CareModal buttonClass="mobile-care-link" onOpen={close}/>
        <Link onClick={close} href="/about" className={active(pathname,"/about")?"active":""}>About <span>❧</span></Link>
        {!loggedIn&&<Link onClick={close} href="/track" className={active(pathname,"/track")?"active":""}>Track Order <span>⌁</span></Link>}
        <Link onClick={close} href="/account" className={active(pathname,"/account")?"active":""}>My Account <span>⌂</span></Link>
        <Link onClick={close} href="/basket" className={active(pathname,"/basket")?"active":""}>My Basket <span className="drawer-basket-count">{count}</span></Link>
      </nav>
      <div className="mobile-owner-zone"><span className="eyebrow">Owner</span><AdminWorkshopLink/></div>
      <div className="mobile-drawer-footer">❀ &nbsp; tiny things, made with a little whimsy &nbsp; ❧</div>
    </aside>
  </div>
  </header>;
}
