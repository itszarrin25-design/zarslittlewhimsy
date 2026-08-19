import { NextResponse } from "next/server";
import { createHash, randomBytes, randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

function text(fd: FormData, key: string) { return String(fd.get(key) || "").trim(); }
function hashToken(token: string) { return createHash("sha256").update(token).digest("hex"); }

export async function POST(request: Request) {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const fd = await request.formData();
  const name = text(fd, "name");
  const email = text(fd, "email");
  const productType = text(fd, "productType");
  const theme = text(fd, "theme");
  const quantity = Math.max(1, Number(text(fd, "quantity") || 1));
  if (!name || !email.includes("@") || !productType || !theme) return NextResponse.json({ error: "Please complete the required custom-request fields." }, { status: 400 });

  const server = await createServerClient();
  const user = server ? (await server.auth.getUser()).data.user : null;
  const { data: ref, error: refError } = await admin.rpc("next_reference_number", { p_prefix: "CR" });
  if (refError || !ref) return NextResponse.json({ error: "Could not create a request number." }, { status: 500 });

  const token = randomBytes(24).toString("hex");
  const { data, error } = await admin.from("custom_requests").insert({
    request_number: ref,
    profile_id: user?.id || null,
    customer_name: name,
    email,
    instagram: text(fd, "instagram") || null,
    product_type: productType,
    quantity,
    theme,
    colors: text(fd, "colors") || null,
    budget: text(fd, "budget") || null,
    needed_by: text(fd, "neededBy") || null,
    customer_notes: text(fd, "notes") || null,
    guest_token_hash: hashToken(token),
  }).select("id,request_number").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const files = fd.getAll("references").filter((v): v is File => v instanceof File && v.size > 0);
  for (const file of files.slice(0, 6)) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${data.id}/${randomUUID()}-${safeName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const upload = await admin.storage.from("custom-references").upload(path, bytes, { contentType: file.type || "application/octet-stream", upsert: false });
    if (!upload.error) await admin.from("custom_request_references").insert({ request_id: data.id, storage_path: path, original_name: file.name });
  }

  await admin.from("custom_messages").insert({ request_id: data.id, sender: "customer", body: `Initial request submitted: ${theme}`, read_by_customer: true });
  return NextResponse.json({ requestNumber: data.request_number, chatToken: token });
}
