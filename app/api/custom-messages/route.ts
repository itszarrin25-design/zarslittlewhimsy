import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

function hashToken(token: string) { return createHash("sha256").update(token).digest("hex"); }

async function canAccess(requestNumber: string, token?: string | null) {
  const admin = createAdminClient();
  if (!admin) return { admin: null, custom: null };
  const { data: custom } = await admin.from("custom_requests").select("id,request_number,profile_id,guest_token_hash,product_type,status,agreed_details").eq("request_number", requestNumber).maybeSingle();
  if (!custom) return { admin, custom: null };
  const server = await createServerClient();
  const user = server ? (await server.auth.getUser()).data.user : null;
  const tokenOk = !!token && !!custom.guest_token_hash && hashToken(token) === custom.guest_token_hash;
  const profileOk = !!user && custom.profile_id === user.id;
  return { admin, custom: tokenOk || profileOk ? custom : null };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestNumber = (url.searchParams.get("request") || "").trim().toUpperCase();
  const token = url.searchParams.get("token");
  const { admin, custom } = await canAccess(requestNumber, token);
  if (!admin) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  if (!custom) return NextResponse.json({ error: "This request chat could not be opened." }, { status: 403 });
  const { data: messages } = await admin.from("custom_messages").select("id,sender,body,created_at,read_by_customer,read_by_admin").eq("request_id", custom.id).order("created_at", { ascending: true });
  await admin.from("custom_messages").update({ read_by_customer: true }).eq("request_id", custom.id).eq("sender", "zar");
  return NextResponse.json({ request: { number: custom.request_number, productType: custom.product_type, status: custom.status, agreedDetails: custom.agreed_details || null }, messages: messages || [] });
}

export async function POST(request: Request) {
  const body = await request.json();
  const requestNumber = String(body.requestNumber || "").trim().toUpperCase();
  const token = body.token ? String(body.token) : null;
  const text = String(body.body || "").trim();
  if (!text) return NextResponse.json({ error: "Message is empty." }, { status: 400 });
  const { admin, custom } = await canAccess(requestNumber, token);
  if (!admin) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  if (!custom) return NextResponse.json({ error: "This request chat could not be opened." }, { status: 403 });
  const { data: message, error } = await admin.from("custom_messages").insert({ request_id: custom.id, sender: "customer", body: text, read_by_customer: true }).select("id,sender,body,created_at,read_by_customer,read_by_admin").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, message });
}
