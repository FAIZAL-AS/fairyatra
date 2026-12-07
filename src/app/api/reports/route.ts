import { NextResponse } from "next/server";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const textValue = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const schema = z.object({
  placeSlug: z.string().min(1).max(100),
  category: z.enum(["stay", "travel", "food"]),
  itemSlug: z.string().min(1).max(140),
  amount: z.coerce.number().finite().positive().max(10_000_000),
  unit: z.string().trim().min(1).max(50),
  observedOn: z.coerce.date(),
  locality: z.string().trim().max(120).optional().default(""),
  conditions: z.string().trim().min(3).max(240),
  description: z.string().trim().max(1000).optional().default(""),
});

async function verifyTurnstile(token: string, request: Request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;
  const body = new URLSearchParams({ secret, response: token });
  const remoteip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (remoteip) body.set("remoteip", remoteip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, cache: "no-store" });
  if (!response.ok) return false;
  const result = await response.json() as { success?: boolean };
  return result.success === true;
}

export async function POST(request: Request) {
  const rate = await checkRateLimit(request, "report", 5, 3600);
  if (!rate.configured) return NextResponse.json({ error: "Report submission is not configured yet." }, { status: 503 });
  if (!rate.allowed) return NextResponse.json({ error: "Please wait before submitting another report." }, { status: 429 });
  const userClient = await createSupabaseServerClient();
  if (!userClient) return NextResponse.json({ error: "Sign-in is not configured yet." }, { status: 503 });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in before submitting a price report." }, { status: 401 });
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "The report form could not be read." }, { status: 400 }); }
  const captchaOk = await verifyTurnstile(textValue(form, "cf-turnstile-response"), request).catch(() => false);
  if (!captchaOk) return NextResponse.json({ error: "Complete the verification and try again." }, { status: 400 });
  const parsed = schema.safeParse(Object.fromEntries(["placeSlug", "category", "itemSlug", "amount", "unit", "observedOn", "locality", "conditions", "description"].map((key) => [key, textValue(form, key)])));
  if (!parsed.success) return NextResponse.json({ error: "Check the required fields and enter a valid report." }, { status: 400 });
  const values = parsed.data;
  if (values.observedOn.getTime() > Date.now() || values.observedOn.getTime() < Date.UTC(2000, 0, 1)) return NextResponse.json({ error: "Choose a valid date in the past." }, { status: 400 });
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "The database is not configured yet." }, { status: 503 });
  const [{ data: place }, { data: category }, { data: item }] = await Promise.all([
    admin.from("places").select("id").eq("slug", values.placeSlug).eq("is_active", true).maybeSingle(),
    admin.from("categories").select("id").eq("slug", values.category).eq("is_active", true).maybeSingle(),
    admin.from("items").select("id,category_id").eq("slug", values.itemSlug).eq("is_active", true).maybeSingle(),
  ]);
  if (!place || !category || !item || item.category_id !== category.id) return NextResponse.json({ error: "Choose a valid destination, category and listed item." }, { status: 400 });
  let localityId: string | null = null;
  if (values.locality) {
    const localitySlug = values.locality.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const { data: locality } = await admin.from("places").select("id").eq("parent_id", place.id).eq("slug", localitySlug).eq("is_active", true).maybeSingle();
    localityId = locality?.id ?? null;
  }

  let receiptPath: string | null = null;
  const receipt = form.get("receipt");
  if (receipt instanceof File && receipt.size > 0) {
    const maxBytes = 4 * 1024 * 1024;
    if (receipt.size > maxBytes) return NextResponse.json({ error: "Receipt photos must be 4 MB or smaller." }, { status: 400 });
    const original = Buffer.from(await receipt.arrayBuffer());
    const detected = await fileTypeFromBuffer(original);
    if (!detected || !["image/jpeg", "image/png", "image/webp"].includes(detected.mime)) return NextResponse.json({ error: "Upload a JPEG, PNG or WebP image." }, { status: 400 });
    try {
      const sanitized = await sharp(original, { limitInputPixels: 20_000_000 }).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
      receiptPath = `${user.id}/${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await admin.storage.from("receipts").upload(receiptPath, sanitized, { contentType: "image/jpeg", upsert: false });
      if (uploadError) return NextResponse.json({ error: "Receipt photo could not be stored. You can submit without it." }, { status: 400 });
    } catch {
      return NextResponse.json({ error: "The uploaded image could not be processed." }, { status: 400 });
    }
  }
  const normalizedConditions = values.conditions.toLocaleLowerCase().replace(/\s+/g, " ").replaceAll("|", "/");
  const normalizedUnit = values.unit.toLocaleLowerCase().replace(/\s+/g, " ").replaceAll("|", "/");
  const { error: insertError } = await admin.from("price_reports").insert({
    contributor_id: user.id, place_id: place.id, locality_id: localityId, locality_label: values.locality || null,
    category_id: category.id, item_id: item.id, amount: values.amount, currency: "INR", unit_label: values.unit,
    observed_on: values.observedOn.toISOString().slice(0, 10),
    conditions: { note: values.conditions || null }, comparison_key: `${normalizedUnit}|${normalizedConditions}`,
    description: values.description || null, receipt_path: receiptPath, status: "pending",
  });
  if (insertError) {
    if (receiptPath) await admin.storage.from("receipts").remove([receiptPath]);
    return NextResponse.json({ error: "The report could not be saved. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ status: "pending" }, { status: 201 });
}
