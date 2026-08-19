import PublicShell from "@/components/PublicShell";import {HeadingDoodle} from "@/components/HeadingDoodle";
const faqs=[
 ["How long does delivery take?","Available items are estimated to arrive in 2–4 days. Pre-order and custom pieces usually need 10–14 days to be made before delivery begins."],
 ["Can I order without an account?","Yes. Guest checkout is available. Keep your Whimsy No. after checkout so you can track the order."],
 ["How much is delivery?","Delivery is TK 70 inside Dhaka and TK 120 outside Dhaka."],
 ["Can I request a custom piece?","Yes. Use Custom Creations to send your idea, colors, references, and budget range. A custom request is discussed first and only becomes an order after the details are agreed."],
 ["What if my basket has available and pre-order items?","Everything ships together by default once all items are ready. You can request separate shipping, but each separate parcel has its own delivery charge."],
 ["How do the stickers work?","Qualifying orders earn stickers for your physical Whimsy Card. Collect all 6 to receive a free little whimsy."],
];
export default function FAQ(){return <PublicShell><section className="page-hero compact"><div className="title-with-doodle"><HeadingDoodle kind="lantern"/><div><span className="eyebrow">Little questions</span><h1>FAQ</h1></div></div></section><section className="shell section faq-list">{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section></PublicShell>}
