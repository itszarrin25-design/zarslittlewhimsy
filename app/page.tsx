import Image from "next/image";
import PublicShell from "@/components/PublicShell";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { HeadingDoodle } from "@/components/HeadingDoodle";
import { getPublicProducts } from "@/lib/server/live-data";

export default async function Home() {
  const products = await getPublicProducts();
  const featured = products.filter(p => p.status === "available" || p.status === "preorder").slice(0, 4);
  return <PublicShell>
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow">Welcome to a tiny handmade world</span>
        <h1>Little things,<br/><em>made with a little whimsy.</em></h1>
        <p>Handmade keychains, phone charms, and tiny treasures — with more little creations slowly growing along the way.</p>
        <div className="button-row">
          <Link href="/shop" className="button primary">Visit the Whimsy Shop</Link>
          <Link href="/custom" className="button secondary">Request a Custom Piece</Link>
        </div>
      </div>
      <div className="hero-illustration" aria-label="A tiny mushroom cottage beside a waterfall with Zar’s black cat">
        <Image src="/illustrations/home-hero-cottage.png" alt="Whimsical mushroom cottage, waterfall and black cat" width={1536} height={1024} priority />
      </div>
    </section>

    <section className="section shell">
      <div className="section-heading">
        <div className="title-with-doodle">
          <HeadingDoodle kind="basket"/>
          <div><span className="eyebrow">A few little things</span><h2>Whimsies looking for a home</h2></div>
        </div>
        <Link href="/shop" className="text-link">See the whole shop →</Link>
      </div>
      <div className="product-grid home-product-grid">{featured.map(p => <ProductCard product={p} key={p.id}/>)}</div>
    </section>

    <section className="custom-home">
      <div className="custom-home-copy">
        <span className="eyebrow">Have a tiny idea?</span>
        <h2>Custom Creations</h2>
        <p>Have a little idea waiting on the other side? Step through with your colors, details, references, and tiny touches, and let’s turn it into a handmade whimsy made just for you. Whether it begins with one of my past designs or something entirely your own, this is where your idea gets to become a little magical thing.</p>
        <Link href="/custom" className="button primary">Tell Me Your Whimsical Idea</Link>
      </div>
      <div className="custom-home-illustration">
        <Image src="/illustrations/home-custom-portal.png" alt="Zar’s black cat stepping through a magical portal" width={1254} height={1254}/>
      </div>
    </section>

    <section className="section split-story">
      <div className="storybook-card">
        <span className="eyebrow">A tiny reward journey</span>
        <h2>Fill your Whimsy Card</h2>
        <p>Qualifying orders come with stickers for your current physical Whimsy Card. Each card series has its own little collection to complete, and a free little whimsy waits at the end.</p>
        <div className="program-sticker-slots" aria-label="Whimsy sticker collection preview"><span>✦</span><span>❀</span><span>☾</span><span>❧</span><span>✧</span><span>♡</span></div>
      </div>
      <div className="fairy-note">
        <div className="title-with-doodle">
          <HeadingDoodle kind="flower"/>
          <div><span className="eyebrow">Handmade, slowly</span><h2>A little shop that can grow</h2></div>
        </div>
        <p>Zar’s Little Whimsy begins with keychains and phone charms, then leaves room for trinket trays, tiny desk calendars, crochet, and whatever small handmade ideas wander in next.</p>
        <Link href="/about" className="button secondary">About Zar’s Little Whimsy</Link>
      </div>
    </section>
  </PublicShell>;
}
