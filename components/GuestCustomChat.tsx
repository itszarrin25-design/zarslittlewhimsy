"use client";

import { useEffect, useState } from "react";
import { demoCustomRequests } from "@/lib/demo-data";

type ChatMessage = { id: string; from: "customer" | "zar"; text: string; time: string };

export default function GuestCustomChat({ id, token = "" }: { id: string; token?: string }) {
  const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL;
  const source = demoCustomRequests.find(r => r.id === id);
  const [productType, setProductType] = useState(source?.productType || "Custom Piece");
  const [status, setStatus] = useState(source?.status || "new");
  const [agreedDetails, setAgreedDetails] = useState(source?.agreedDetails || "");
  const [messages, setMessages] = useState<ChatMessage[]>(source?.messages || [{ id: "demo-1", from: "zar", text: "Your request is here. Send any extra details or questions in this chat.", time: "Just now" }]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isDemo) return;
    void (async () => {
      const qs = new URLSearchParams({ request: id });
      if (token) qs.set("token", token);
      const response = await fetch(`/api/custom-messages?${qs}`);
      const data = await response.json();
      if (!response.ok) { setError(data.error || "This request chat could not be opened."); return; }
      setProductType(data.request.productType);
      setStatus(data.request.status);
      setAgreedDetails(data.request.agreedDetails || "");
      setMessages(data.messages.map((m: { id: string; sender: "customer" | "zar"; body: string; created_at: string }) => ({ id: m.id, from: m.sender, text: m.body, time: new Date(m.created_at).toLocaleString() })));
    })();
  }, [id, isDemo, token]);

  async function send() {
    const value = text.trim();
    if (!value) return;
    setError("");
    if (!isDemo) {
      const response = await fetch("/api/custom-messages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ requestNumber: id, token, body: value }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Could not send the message."); return; }
    }
    setMessages(m => [...m, { id: `local-${Date.now()}`, from: "customer", text: value, time: "Just now" }]);
    setText("");
  }

  return (
    <div className="guest-chat-card">
      <div className="guest-chat-head"><div><span className="eyebrow">Custom Request {id}</span><h2>{productType}</h2></div><span className="status-chip"><b>{status.replace("_", " ")}</b><small>request status</small></span></div>
      {isDemo && <p className="soft-note">Demo conversation. On the live site this request chat is private to the customer and Zar.</p>}
      {agreedDetails && <div className="agreed-details-public"><b>Agreed Custom Details</b><p>{agreedDetails}</p></div>}
      {error && <p className="error-text">{error}</p>}
      <div className="chat-thread">{messages.map(m => <div key={m.id} className={`chat-bubble ${m.from}`}><b>{m.from === "zar" ? "Zar" : "You"}</b><p>{m.text}</p><small>{m.time}</small></div>)}</div>
      <div className="chat-compose"><textarea rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="Add another detail or question…" /><button type="button" className="button primary" onClick={send}>Send Message</button></div>
    </div>
  );
}
