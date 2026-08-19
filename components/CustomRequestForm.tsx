"use client";

import { useState } from "react";
import { siteConfig } from "@/lib/site-config";

export default function CustomRequestForm() {
  const types = siteConfig.customProductTypes.filter(x => x.enabled);
  const [type, setType] = useState(types[0]?.id || "");
  const [sent, setSent] = useState(false);
  const [requestNumber, setRequestNumber] = useState("CR-0014");
  const [chatToken, setChatToken] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSending(true);
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("productType", types.find(t => t.id === type)?.label || type);

    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const response = await fetch("/api/custom-requests", { method: "POST", body: fd });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not send the request.");
        setRequestNumber(data.requestNumber);
        setChatToken(data.chatToken || "");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not send the request.");
        setSending(false);
        return;
      }
    }

    setSending(false);
    setSent(true);
  }

  if (sent) {
    const chatHref = `/custom/chat/${requestNumber}${chatToken ? `?token=${encodeURIComponent(chatToken)}` : ""}`;
    return <div className="success-panel"><span className="success-sparkle">✦</span><h2>Your idea has arrived.</h2><p>Custom Request <b>{requestNumber}</b> has been created.</p><p>You can continue adding details in the request chat. Custom pieces usually take around <b>10–14 days</b> to make once the details are agreed.</p><a className="button primary" href={chatHref}>Open Request Chat</a><p className="soft-note">Keep this request link or number somewhere safe. If you have a customer account, the request can also appear under My Account.</p></div>;
  }

  return (
    <form className="custom-form" onSubmit={submit}>
      <section>
        <h2>1. What would you like made?</h2>
        <div className="choice-grid compact-choices">
          {types.map(t => <label key={t.id} className={type === t.id ? "choice-card selected" : "choice-card"}><input type="radio" name="typeChoice" checked={type === t.id} onChange={() => setType(t.id)} /><strong>{t.label}</strong></label>)}
        </div>
      </section>

      <section>
        <h2>2. A few details about you</h2>
        <div className="form-grid two">
          <label>Name<input name="name" required placeholder="Your name" /></label>
          <label>Instagram username <small>(optional)</small><input name="instagram" placeholder="@username" /></label>
          <label className="span-two">Email<input name="email" type="email" required placeholder="you@example.com" /></label>
        </div>
      </section>

      <section>
        <h2>3. Tell me about your idea</h2>
        <div className="form-grid two">
          <label>Quantity<input name="quantity" type="number" min="1" defaultValue="1" /></label>
          <label>Preferred colors<input name="colors" placeholder="e.g. dusty pink, sage, cream" /></label>
          <label>Theme / idea<textarea name="theme" rows={5} required placeholder="Describe the little idea you have in mind" /></label>
          <label>Budget range (optional)<input name="budget" placeholder="e.g. TK 300–450" /></label>
          <label>Needed by <small>(optional)</small><input name="neededBy" type="date"/><small>Leave blank if there’s no specific deadline.</small></label>
          <label>Reference images <small>(optional, up to 6)</small><input name="references" type="file" multiple accept="image/*" /></label>
          <label className="span-two">Anything else Zar should know? <small>(optional)</small><textarea name="notes" rows={4} placeholder="Names, details, hardware preference, little changes…" /></label>
        </div>
        <p className="form-note">Custom pieces are made slowly and carefully. Please allow around <b>10–14 days</b> for your piece to be made once the details are agreed.</p>
      </section>

      {error && <p className="error-text">{error}</p>}
      <button className="button primary custom-submit" type="submit" disabled={sending}>{sending ? "Sending your idea…" : "Send My Custom Request"}</button>
      <div className="instagram-contact"><span>Want to talk first? You can also message Zar’s Little Whimsy on Instagram.</span><a href={siteConfig.instagramUrl} target="_blank" rel="noreferrer" className="instagram-chip"><span aria-hidden>◎</span> {siteConfig.instagram} ↗</a></div>
    </form>
  );
}
