export type PublishedPriceReference = {
  id: string;
  provider: string;
  item: string;
  amount: number;
  unit: string;
  kind: "starting" | "menu";
  checkedAt: string;
  sourceUrl: string;
};

const ttdcUrl = "https://www.ttdc.in/";
const ttdcBookingUrl = "https://ttdc.in/ttdc-public-boat/boat";
const hindustanMenuUrl = "https://hindustanhotel.co.in/menu.php";

async function readPage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "FairYatra/1.0 (+https://fairyatra.vercel.app)" },
    });
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  }
}

function readTtdcStartingFare(html: string, checkedAt: string): PublishedPriceReference | null {
  const place = /<span\b[^>]*id=["']dtlImage_lblBoatTypeId_(\d+)["'][^>]*>\s*Ooty\b/i.exec(html);
  if (!place) return null;
  const fare = new RegExp(`<span\\b[^>]*id=["']dtlImage_Label1_${place[1]}["'][^>]*>\\s*(?:\\u20b9|&#8377;|&#x20b9;)\\s*([\\d,]+)`, "i").exec(html);
  if (!fare) return null;
  return {
    id: "ttdc-ooty-starting-fare",
    provider: "Tamil Nadu Tourism Development Corporation (TTDC)",
    item: "Ooty boat-house ride",
    amount: Number(fare[1].replaceAll(",", "")),
    unit: "Starting fare; ride type and booking terms vary",
    kind: "starting",
    checkedAt,
    sourceUrl: ttdcBookingUrl,
  };
}

function readHindustanMenu(html: string, checkedAt: string): PublishedPriceReference[] {
  const shownItems = new Set(["coffee", "tea", "chicken biryani", "veg fried rice", "meals veg"]);
  const cards = /<h3\b[^>]*>\s*([^<]+?)\s*<\/h3>[\s\S]{0,650}?<p class=["']menu-serving-size["']>\s*([^<]+?)\s*<\/p>[\s\S]{0,240}?<p class=["']menu-price["']>\s*(?:\u20b9|&#8377;|&#x20b9;)\s*([\d,.]+)/gi;
  const references: PublishedPriceReference[] = [];
  for (const match of html.matchAll(cards)) {
    const item = match[1].replace(/\s+/g, " ").trim();
    if (!shownItems.has(item.toLocaleLowerCase())) continue;
    references.push({
      id: `hindustan-${item.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      provider: "Hindustan Hotel - Fingerpost, Ooty",
      item,
      amount: Number(match[3].replaceAll(",", "")),
      unit: match[2].replace(/\s+/g, " ").trim(),
      kind: "menu",
      checkedAt,
      sourceUrl: hindustanMenuUrl,
    });
  }
  return references;
}

export async function getPublishedPriceReferences(placeSlug: string, categorySlug?: string): Promise<PublishedPriceReference[]> {
  if (placeSlug !== "ooty") return [];
  const checkedAt = new Date().toISOString();
  const [ttdcHtml, menuHtml] = await Promise.all([
    !categorySlug || categorySlug === "travel" ? readPage(ttdcUrl) : Promise.resolve(null),
    !categorySlug || categorySlug === "food" ? readPage(hindustanMenuUrl) : Promise.resolve(null),
  ]);
  const results: PublishedPriceReference[] = [];
  if (ttdcHtml) {
    const price = readTtdcStartingFare(ttdcHtml, checkedAt);
    if (price) results.push(price);
  }
  if (menuHtml) results.push(...readHindustanMenu(menuHtml, checkedAt));
  return results;
}
