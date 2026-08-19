import PublicShell from "@/components/PublicShell";
import { HeadingDoodle } from "@/components/HeadingDoodle";

export default function Care() {
  return (
    <PublicShell>
      <section className="page-hero compact">
        <div className="title-with-doodle">
          <HeadingDoodle kind="mushroom" />
          <div><span className="eyebrow">Clay Care</span><h1>A little care for your little whimsy</h1></div>
        </div>
        <div className="care-page-points">
          <p><b>Keep dry</b><span>Please don’t wash or soak.</span></p>
          <p><b>Wipe gently</b><span>Use a soft, dry cloth.</span></p>
          <p><b>Handle with care</b><span>Avoid rough handling or bending.</span></p>
          <p><b>Store somewhere dry</b><span>Give your little whimsy a safe resting place.</span></p>
        </div>
        <div className="care-doodle-garden" aria-hidden="true"><span>✦</span><span>❀</span><span>🍄</span><span>❧</span><span>✧</span></div>
      </section>
    </PublicShell>
  );
}
