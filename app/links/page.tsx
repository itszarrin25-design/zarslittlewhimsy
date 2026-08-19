import Image from "next/image";
import Link from "next/link";
import {siteConfig} from "@/lib/site-config";

export default function Links(){
  return <main className="links-page links-page-v2">
    <div className="link-bio-ambient" aria-hidden="true">
      <span className="bio-float bio-float-1">🍄</span>
      <span className="bio-float bio-float-2">🌸</span>
      <span className="bio-float bio-float-3">🌿</span>
      <span className="bio-float bio-float-4">🎀</span>
      <span className="bio-float bio-float-5">☘</span>
      <span className="bio-float bio-float-6">🐌</span>
      <span className="bio-float bio-float-7 bio-float-soft">✿</span>
      <span className="bio-float bio-float-8">🍃</span>
      <span className="bio-float bio-float-9 bio-float-soft">♡</span>
      <span className="bio-float bio-float-10">🌼</span>
    </div>

    <section className="link-bio-card">
      <div className="link-bio-brand">
        <span className="link-bio-logo">
          <Image src="/brand/mini-icon.png" alt="Zar’s Little Whimsy" width={120} height={120} priority/>
        </span>
        <span className="eyebrow">A little doorway to the whimsy</span>
        <h1>Zar’s Little Whimsy</h1>
      </div>

      <div className="link-bio-label">my little links</div>

      <nav className="link-bio-links" aria-label="Zar’s Little Whimsy links">
        <Link href="/shop"><span>❀</span><b>Visit My Whimsy Shop</b><em>→</em></Link>
        <Link href="/custom"><span>☾</span><b>Request a Custom Whimsy</b><em>→</em></Link>
        <a href={siteConfig.instagramUrl} target="_blank" rel="noreferrer"><span>♡</span><b>Instagram · {siteConfig.instagram}</b><em>↗</em></a>
        <span className="link-bio-disabled" title="Facebook page coming soon"><span>♧</span><b>Facebook · Zar’s Little Whimsy</b><em>soon</em></span>
        <a href="mailto:zarslittlewhimsy@gmail.com"><span>✉</span><b>Contact Me</b><em>→</em></a>
      </nav>

      <div className="link-bio-bottom">
        <span>🍄</span>
        <small>made with a little whimsy</small>
        <span>❀</span>
      </div>
    </section>
  </main>;
}
