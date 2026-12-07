import { NextResponse } from "next/server";
import { z } from "zod";
import { comparePrice, type PriceRange } from "@/lib/pricing";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  placeSlug: z.string().min(1).max(100),
  category: z.enum(["stay", "travel", "food"]),
  item: z.string().trim().min(1).max(140),
  amount: z.coerce.number().finite().positive().max(10_000_000),
  unit: z.string().trim().min(1).max(50),
  conditions: z.string().trim().min(3).max(240),
});

function comparisonKey(unit: string, conditions: string) {
  return `${normalizeComparisonValue(unit)}|${normalizeComparisonValue(conditions)}`;
}

function normalizeComparisonValue(value: string) {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, " ").replaceAll("|", "/");
}

export async function POST(request: Request) {
  const rate = await checkRateLimit(request, "price-check", 30, 60);
  if (!rate.configured) return NextResponse.json({ error: "Price comparison is not configured yet." }, { status: 503 });
  if (!rate.allowed) return NextResponse.json({ error: "Please wait a moment before checking another price." }, { status: 429 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the destination, item and amount, then try again." }, { status: 400 });
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Price information is not connected yet. There are no live comparisons to show." }, { status: 503 });
  const value = parsed.data;
  const { data, error } = await supabase.from("public_price_snapshots")
    .select("p25,p50,p75,unique_contributors,calculated_at")
    .eq("place_slug", value.placeSlug).eq("category_slug", value.category)
    .eq("item_slug", value.item).eq("unit_label", value.unit)
    .eq("comparison_key", comparisonKey(value.unit, value.conditions)).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not retrieve the current comparison. Try again shortly." }, { status: 502 });
  if (!data) return NextResponse.json({ verdict: "insufficient" });
  const range: PriceRange = {
    p25: Number(data.p25), median: Number(data.p50), p75: Number(data.p75),
    contributorCount: data.unique_contributors, reportCount: data.unique_contributors,
    lastUpdated: data.calculated_at,
  };
  return NextResponse.json({ verdict: comparePrice(value.amount, range), range });
}
