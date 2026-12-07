import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create_place"), name: z.string().trim().min(1).max(120), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100), placeType: z.enum(["state", "destination", "locality", "neighbourhood"]), parentSlug: z.string().max(100).optional().default(""), stateName: z.string().max(120).optional().default("") }),
  z.object({ action: z.literal("create_item"), category: z.enum(["stay", "travel", "food"]), name: z.string().trim().min(1).max(140), nameTa: z.string().max(140).optional().default(""), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(140), itemType: z.string().trim().min(1).max(40) }),
  z.object({ action: z.literal("update_category"), slug: z.enum(["stay", "travel", "food"]), nameEn: z.string().trim().min(1).max(80), nameTa: z.string().trim().min(1).max(80), freshnessDays: z.coerce.number().int().min(1).max(730), isActive: z.boolean() }),
  z.object({ action: z.literal("update_place"), slug: z.string().max(100), isActive: z.boolean() }),
  z.object({ action: z.literal("update_item"), id: z.string().uuid(), isActive: z.boolean() }),
]);

export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Check the catalogue fields and try again." }, { status: 400 });
  const session = await createSupabaseServerClient(); const { data: { user } } = session ? await session.auth.getUser() : { data: { user: null } };
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const admin = createSupabaseAdminClient(); if (!admin) return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  const { data: role } = await admin.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
  if (!role) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const value = input.data; let targetTable = ""; let targetId = ""; let errorText = "";
  if (value.action === "create_place") {
    if (value.placeType !== "state" && !value.parentSlug) return NextResponse.json({ error: "Choose a parent destination for this locality." }, { status: 400 });
    const parent = value.parentSlug ? await admin.from("places").select("id,state_name").eq("slug", value.parentSlug).eq("is_active", true).maybeSingle() : { data: null };
    if (value.parentSlug && !parent.data) return NextResponse.json({ error: "The selected parent place was not found." }, { status: 400 });
    const { data, error } = await admin.from("places").insert({ name: value.name, slug: value.slug, place_type: value.placeType, parent_id: parent.data?.id ?? null, state_name: value.stateName || parent.data?.state_name || null }).select("id").single();
    targetTable = "places"; targetId = data?.id ?? ""; errorText = error?.message ?? "";
  } else if (value.action === "create_item") {
    const { data: category } = await admin.from("categories").select("id").eq("slug", value.category).maybeSingle();
    if (!category) return NextResponse.json({ error: "The category was not found." }, { status: 400 });
    const { data, error } = await admin.from("items").insert({ category_id: category.id, name: value.name, name_ta: value.nameTa || null, slug: value.slug, item_type: value.itemType }).select("id").single();
    targetTable = "items"; targetId = data?.id ?? ""; errorText = error?.message ?? "";
  } else if (value.action === "update_category") {
    const { error } = await admin.from("categories").update({ name_en: value.nameEn, name_ta: value.nameTa, freshness_days: value.freshnessDays, is_active: value.isActive }).eq("slug", value.slug);
    targetTable = "categories"; targetId = value.slug; errorText = error?.message ?? "";
  } else if (value.action === "update_place") {
    const { error } = await admin.from("places").update({ is_active: value.isActive }).eq("slug", value.slug);
    targetTable = "places"; targetId = value.slug; errorText = error?.message ?? "";
  } else {
    const { error } = await admin.from("items").update({ is_active: value.isActive }).eq("id", value.id);
    targetTable = "items"; targetId = value.id; errorText = error?.message ?? "";
  }
  if (errorText) return NextResponse.json({ error: "The catalogue change could not be saved. Check for duplicate names or slugs." }, { status: 400 });
  await admin.from("audit_logs").insert({ actor_id: user.id, action: `catalog.${value.action}`, target_table: targetTable, target_id: targetId });
  return NextResponse.json({ ok: true });
}
