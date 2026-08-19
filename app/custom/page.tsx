import Image from "next/image";
import PublicShell from "@/components/PublicShell";
import CustomRequestForm from "@/components/CustomRequestForm";
import {HeadingDoodle} from "@/components/HeadingDoodle";

export default function Custom(){return <PublicShell>
  <section className="page-hero compact illustrated-page-hero custom-title-hero">
    <div className="hero-title-copy"><div className="title-with-doodle"><HeadingDoodle kind="star"/><div><span className="eyebrow">Made for your idea</span><h1>Custom Creations</h1></div></div><p>Bring the little idea in your head — colors, details, references and all. We can shape it together into a custom whimsy made especially for you.</p></div>
    <div className="page-hero-art custom-page-art"><span className="soft-hero-decor d1">🌙</span><span className="soft-hero-decor d2">🔮</span><span className="soft-hero-decor d3">🧪</span><span className="soft-hero-decor d4">🌸</span><Image src="/illustrations/custom-witch-cat.png" alt="Black cat in a witch hat making something magical" width={1379} height={1141} priority/></div>
  </section>
  <section className="shell section custom-form-wrap"><div className="title-with-doodle form-title"><HeadingDoodle kind="flower"/><div><span className="eyebrow">A tiny idea takes shape</span><h2>Send a custom request</h2></div></div><CustomRequestForm/></section>
</PublicShell>}
