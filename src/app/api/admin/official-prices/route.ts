import { NextResponse } from "next/server";
import { z } from "zod";
import { parseCsv } from "@/lib/csv";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const requiredHeaders = ["place_slug", "category_slug", "item_slug", "amount", "currency", "unit_label", "effective_date", "source_name", "source_url", "source_published_at"];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const rowSchema = z.object({
  place_slug: z.string().min(1).max(100), category_slug: z.enum(["stay", "travel", "food"]), item_slug: z.string().min(1).max(140),
  amount: z.coerce.number().finite().positive().max(10_000_000), currency: z.literal("INR"), unit_label: z.string().trim().min(1).max(50),
  effective_date: z.string().regex(datePattern), source_name: z.string().trim().min(1).max(180), source_url: z.string().max(500), source_published_at: z.string().regex(datePattern),
});

export async function POST(request: Request) {
  const userClient = await createSupabaseServerClient();
  const { data: { user } } = userClient ? await userClient.auth.getUser() : { data: { user: null } };
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  const { data: role } = await admin.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
  if (!role) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const form = await request.formData().catch(() => null); const upload = form?.get("csv");
  if (!(upload instanceof File) || upload.size < 1 || upload.size > 1_000_000) return NextResponse.json({ error: "Choose a CSV file smaller than 1 MB." }, { status: 400 });
  let rows: string[][];
  try { rows = parseCsv(await upload.text()); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read CSV." }, { status: 400 }); }
  if (rows.length < 2 || rows.length > 1001) return NextResponse.json({ error: "CSV must contain between 1 and 1000 data rows." }, { status: 400 });
  const headers = rows[0].map((header) => header.trim().toLowerCase());
  if (new Set(headers).size !== headers.length || requiredHeaders.some((header) => !headers.includes(header))) return NextResponse.json({ error: `CSV needs these headers: ${requiredHeaders.join(", ")}` }, { status: 400 });
  const indexes = new Map(headers.map((header, index) => [header, index]));
  const validRows: z.infer<typeof rowSchema>[] = [];
  for (const [rowIndex, cells] of rows.slice(1).entries()) {
    if (cells.length !== headers.length) return NextResponse.json({ error: `Row ${rowIndex + 2} has ${cells.length} columns; expected ${headers.length}.` }, { status: 400 });
    const candidate = Object.fromEntries(requiredHeaders.map((header) => [header, (cells[indexes.get(header)!] ?? "").trim()]));
    const result = rowSchema.safeParse(candidate);
    if (!result.success) return NextResponse.json({ error: `Row ${rowIndex + 2} has invalid or missing values.` }, { status: 400 });
    for (const date of [result.data.effective_date, result.data.source_published_at]) {
      const parsedDate = new Date(`${date}T00:00:00.000Z`);
      if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) return NextResponse.json({ error: `Row ${rowIndex + 2} has an invalid date.` }, { status: 400 });
    }
    if (result.data.source_url) {
      try { if (!["http:", "https:"].includes(new URL(result.data.source_url).protocol)) throw new Error(); }
      catch { return NextResponse.json({ error: `Row ${rowIndex + 2} has an invalid source URL.` }, { status: 400 }); }
    }
    validRows.push(result.data);
  }
  const placeSlugs = [...new Set(validRows.map((row) => row.place_slug))];
  const categorySlugs = [...new Set(validRows.map((row) => row.category_slug))];
  const itemSlugs = [...new Set(validRows.map((row) => row.item_slug))];
  const [{ data: places }, { data: categories }, { data: items }] = await Promise.all([
    admin.from("places").select("id,slug").in("slug", placeSlugs),
    admin.from("categories").select("id,slug").in("slug", categorySlugs),
    admin.from("items").select("id,slug,category_id").in("slug", itemSlugs),
  ]);
  const placeBySlug = new Map((places ?? []).map((row) => [row.slug, row.id]));
  const categoryBySlug = new Map((categories ?? []).map((row) => [row.slug, row.id]));
  const itemByKey = new Map((items ?? []).map((row) => [`${row.category_id}:${row.slug}`, row.id]));
  const sourceIds = new Map<string, string>(); const records = [] as Array<Record<string, string | number>>;
  for (const row of validRows) {
    const placeId = placeBySlug.get(row.place_slug); const categoryId = categoryBySlug.get(row.category_slug);
    const itemId = categoryId ? itemByKey.get(`${categoryId}:${row.item_slug}`) : undefined;
    if (!placeId || !categoryId || !itemId) return NextResponse.json({ error: `Unknown destination or item: ${row.place_slug}/${row.item_slug}.` }, { status: 400 });
    const sourceKey = `${row.source_name}|${row.source_url}|${row.source_published_at}`;
    let sourceId = sourceIds.get(sourceKey);
    if (!sourceId) {
      let sourceQuery = admin.from("sources").select("id").eq("source_type", "official").eq("name", row.source_name).eq("published_at", row.source_published_at);
      sourceQuery = row.source_url ? sourceQuery.eq("url", row.source_url) : sourceQuery.is("url", null);
      const { data: existing } = await sourceQuery.limit(1).maybeSingle();
      if (existing) sourceId = existing.id;
      else {
        const { data: created, error } = await admin.from("sources").insert({ source_type: "official", name: row.source_name, url: row.source_url || null, published_at: row.source_published_at, effective_from: row.effective_date }).select("id").single();
        if (error || !created) return NextResponse.json({ error: "Could not record the official source." }, { status: 500 });
        sourceId = created.id;
      }
      if (!sourceId) return NextResponse.json({ error: "Could not resolve the official source." }, { status: 500 });
      sourceIds.set(sourceKey, sourceId);
    }
    records.push({ source_id: sourceId, place_id: placeId, category_id: categoryId, item_id: itemId, amount: row.amount, currency: "INR", unit_label: row.unit_label, effective_date: row.effective_date });
  }
  const unique = new Map(records.map((record) => [`${record.source_id}|${record.place_id}|${record.item_id}|${record.effective_date}|${record.unit_label}`, record]));
  const { data: imported, error: importError } = await admin.from("official_prices").upsert([...unique.values()], { onConflict: "source_id,place_id,item_id,effective_date,unit_label", ignoreDuplicates: true }).select("id");
  if (importError) return NextResponse.json({ error: "The official price import failed validation in the database." }, { status: 400 });
  await admin.from("audit_logs").insert({ actor_id: user.id, action: "official_prices.import", target_table: "official_prices", target_id: "csv", metadata: { rows_received: validRows.length, inserted: imported?.length ?? 0 } });
  return NextResponse.json({ imported: imported?.length ?? 0, duplicates: validRows.length - (imported?.length ?? 0) }, { status: 200 });
}
