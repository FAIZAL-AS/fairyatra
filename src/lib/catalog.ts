import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export async function readSelectedPlace() {
  const value = (await cookies()).get("fy-place")?.value;
  return value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : undefined;
}
export type Place = { id: string; name: string; slug: string; locality?: string | null };
export type PublicSnapshot = {
  id: string; item_name: string; item_name_ta: string | null; item_slug: string; category_slug: string; unit_label: string;
  p25: number; p50: number; p75: number; unique_contributors: number;
  calculated_at: string; last_observed_on: string | null; source_summary: string | null; comparison_conditions: string;
};
export type CatalogItem = { id: string; name: string; name_ta: string | null; slug: string; category_slug: string };
export type OfficialPrice = { id: string; amount: number; currency: string; unit_label: string; effective_date: string; source_name: string; source_url: string | null; source_published_at: string | null };

export async function getPlaces(): Promise<Place[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase.from("places").select("id,name,slug").eq("place_type", "destination").eq("is_active", true).order("name");
  return data ?? [];
}

export async function getSnapshots(placeSlug?: string, categorySlug?: string, search?: string): Promise<PublicSnapshot[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const select = "id,item_name,item_name_ta,item_slug,category_slug,unit_label,p25,p50,p75,unique_contributors,calculated_at,last_observed_on,source_summary,comparison_conditions";
  const base = () => {
    let query = supabase.from("public_price_snapshots").select(select).order("calculated_at", { ascending: false }).limit(20);
    if (placeSlug) query = query.eq("place_slug", placeSlug);
    if (categorySlug) query = query.eq("category_slug", categorySlug);
    return query;
  };
  if (!search?.trim()) {
    const { data } = await base(); return (data ?? []) as PublicSnapshot[];
  }
  const term = search.trim().slice(0, 80).replace(/[%_\\]/g, "\\$&");
  const [{ data: en }, { data: ta }] = await Promise.all([base().ilike("item_name", `%${term}%`), base().ilike("item_name_ta", `%${term}%`)]);
  return [...new Map([...(en ?? []), ...(ta ?? [])].map((row) => [row.id, row])).values()] as PublicSnapshot[];
}

export async function getOfficialPrices(placeSlug: string, categorySlug: string, itemSlug: string): Promise<OfficialPrice[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const [{ data: place }, { data: category }] = await Promise.all([
    supabase.from("places").select("id").eq("slug", placeSlug).eq("is_active", true).maybeSingle(),
    supabase.from("categories").select("id").eq("slug", categorySlug).eq("is_active", true).maybeSingle(),
  ]);
  if (!place || !category) return [];
  const { data: item } = await supabase.from("items").select("id").eq("category_id", category.id).eq("slug", itemSlug).eq("is_active", true).maybeSingle();
  if (!item) return [];
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase.from("official_prices")
    .select("id,amount,currency,unit_label,effective_date,source:sources(name,url,published_at,effective_until)")
    .eq("place_id", place.id).eq("category_id", category.id).eq("item_id", item.id).lte("effective_date", today).order("effective_date", { ascending: false });
  return ((data ?? []) as unknown as Array<{ id: string; amount: number; currency: string; unit_label: string; effective_date: string; source: { name: string; url: string | null; published_at: string | null; effective_until: string | null } | null }>)
    .filter((row) => !row.source?.effective_until || row.source.effective_until >= today)
    .map((row) => ({ id: row.id, amount: Number(row.amount), currency: row.currency, unit_label: row.unit_label, effective_date: row.effective_date, source_name: row.source?.name ?? "Official source", source_url: row.source?.url ?? null, source_published_at: row.source?.published_at ?? null }));
}

export async function getCatalogItems(): Promise<CatalogItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const [{ data: items }, { data: categories }] = await Promise.all([
    supabase.from("items").select("id,name,name_ta,slug,category_id").eq("is_active", true).order("name"),
    supabase.from("categories").select("id,slug").eq("is_active", true),
  ]);
  const categoryById = new Map((categories ?? []).map((category) => [category.id, category.slug]));
  return (items ?? []).flatMap((item) => {
    const category_slug = categoryById.get(item.category_id);
    return category_slug ? [{ id: item.id, name: item.name, name_ta: item.name_ta, slug: item.slug, category_slug }] : [];
  });
}
