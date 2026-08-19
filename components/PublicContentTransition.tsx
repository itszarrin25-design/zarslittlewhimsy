"use client";import {usePathname} from "next/navigation";
export default function PublicContentTransition({children}:{children:React.ReactNode}){const p=usePathname();return <main key={p} className="public-main public-panel-transition">{children}</main>}
