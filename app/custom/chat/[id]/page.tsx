import PublicShell from "@/components/PublicShell";
import GuestCustomChat from "@/components/GuestCustomChat";
import { HeadingDoodle } from "@/components/HeadingDoodle";

export default async function CustomChatPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }) {
  const { id } = await params;
  const { token = "" } = await searchParams;
  return (
    <PublicShell>
      <section className="page-hero compact">
        <div className="title-with-doodle"><HeadingDoodle kind="star" /><div><span className="eyebrow">Keep the little idea together</span><h1>Custom Request Chat</h1></div></div>
      </section>
      <section className="shell section narrow"><GuestCustomChat id={id} token={token} /></section>
    </PublicShell>
  );
}
