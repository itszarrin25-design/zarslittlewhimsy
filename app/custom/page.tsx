import Image from "next/image";
import PublicShell from "@/components/PublicShell";
import CustomRequestForm from "@/components/CustomRequestForm";
import {HeadingDoodle} from "@/components/HeadingDoodle";

export default function Custom(){
  return <PublicShell>
    <section className="page-hero compact illustrated-page-hero custom-title-hero">
      <div className="hero-title-copy">
        <div className="title-with-doodle">
          <HeadingDoodle kind="star"/>
          <div>
            <span className="eyebrow">Made for your idea</span>
            <h1>Custom Creations</h1>
          </div>
        </div>
        <p>Bring the little idea in your head — colors, details, references and all. We can shape it together into a custom whimsy made especially for you.</p>
      </div>

      <div className="page-hero-art custom-page-art sticker-ring-art">
        <span className="soft-hero-decor custom-ring-sticker custom-ring-1">🌙</span>
        <span className="soft-hero-decor custom-ring-sticker custom-ring-2">🔮</span>
        <span className="soft-hero-decor custom-ring-sticker custom-ring-3">🧹</span>
        <span className="soft-hero-decor custom-ring-sticker custom-ring-4">🌸</span>
        <span className="soft-hero-decor custom-ring-sticker custom-ring-5 candle-sticker">🕯️</span>

        <div className="hero-art-core">
          <Image
            src="/illustrations/custom-witch-cat.png"
            alt="Black cat in a witch hat making something magical"
            width={1379}
            height={1141}
            priority
          />
        </div>
      </div>
    </section>

    <section className="shell section custom-form-wrap">
      <div className="title-with-doodle form-title">
        <HeadingDoodle kind="flower"/>
        <div>
          <span className="eyebrow">A tiny idea takes shape</span>
          <h2>Send a custom request</h2>
        </div>
      </div>
      <CustomRequestForm/>
    </section>
  </PublicShell>;
}
