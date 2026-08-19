import Image from "next/image";
import PublicShell from "@/components/PublicShell";
import ShopBrowser from "@/components/ShopBrowser";
import {HeadingDoodle} from "@/components/HeadingDoodle";
import {getPublicProducts} from "@/lib/server/live-data";

export default async function Shop(){
  const products=await getPublicProducts();

  return <PublicShell>
    <section className="page-hero compact illustrated-page-hero shop-title-hero">
      <div className="hero-title-copy">
        <div className="title-with-doodle">
          <HeadingDoodle kind="mushroom"/>
          <div>
            <span className="eyebrow">Made by hand</span>
            <h1>Whimsy Shop</h1>
          </div>
        </div>
        <p>Little handmade things, ready to find a home.</p>
      </div>

      <div className="page-hero-art shop-page-art sticker-ring-art">
        <span className="soft-hero-decor shop-ring-sticker shop-ring-1">🍄</span>
        <span className="soft-hero-decor shop-ring-sticker shop-ring-2">🌿</span>
        <span className="soft-hero-decor shop-ring-sticker shop-ring-3">🌼</span>
        <span className="soft-hero-decor shop-ring-sticker shop-ring-4">🐌</span>
        <span className="soft-hero-decor shop-ring-sticker shop-ring-5">🍃</span>

        <div className="hero-art-core">
          <Image
            src="/illustrations/shop-stump.png"
            alt="Tiny woodland stump shop with a black cat"
            width={1422}
            height={1254}
            priority
          />
        </div>
      </div>
    </section>

    <section className="shell section">
      <ShopBrowser products={products}/>
    </section>
  </PublicShell>;
}
