"use client";
import {usePathname} from "next/navigation";
import SiteHeader from "./SiteHeader";
export default function GlobalPublicHeader(){const p=usePathname();if(p.startsWith("/workshop")||p.startsWith("/links")||p.startsWith("/auth"))return null;return <SiteHeader/>}
