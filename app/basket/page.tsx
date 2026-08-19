import Image from "next/image";
import PublicShell from "@/components/PublicShell";
import BasketView from "@/components/basket/BasketView";
import {HeadingDoodle} from "@/components/HeadingDoodle";
export default function Basket(){return <PublicShell><section className="page-hero compact illustrated-page-hero basket-page-hero"><div><div className="title-with-doodle"><HeadingDoodle kind="basket"/><div><span className="eyebrow">Tucked together</span><h1>My Basket</h1></div></div><p>Your chosen little whimsies, gathered in one place.</p></div><div className="page-hero-art basket-page-art"><Image src="/illustrations/basket-cat.png" alt="Black cat tucked inside a gift basket" width={1358} height={1159} priority/></div></section><section className="shell section"><BasketView/></section></PublicShell>}
