import { Suspense } from "react";
import PublicShell from "@/components/PublicShell";
import CheckoutForm from "@/components/CheckoutForm";
import { HeadingDoodle } from "@/components/HeadingDoodle";

function CheckoutFormFallback() {
  return (
    <div className="form-card" aria-live="polite">
      <p className="soft-note">Preparing your checkout…</p>
    </div>
  );
}

export default function Checkout() {
  return (
    <PublicShell>
      <section className="page-hero compact">
        <div className="title-with-doodle">
          <HeadingDoodle kind="parcel" />
          <div>
            <span className="eyebrow">Almost on its way</span>
            <h1>Checkout</h1>
          </div>
        </div>
      </section>

      <section className="shell section">
        <Suspense fallback={<CheckoutFormFallback />}>
          <CheckoutForm />
        </Suspense>
      </section>
    </PublicShell>
  );
}
