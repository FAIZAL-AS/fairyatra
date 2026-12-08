import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { getPlaces, getSnapshots, readSelectedPlace } from "@/lib/catalog";
import { getLanguage, getMessages } from "@/lib/i18n";
import { PriceRealtimeRefresh } from "@/components/price-realtime-refresh";
import { PublishedPriceReferences } from "@/components/published-price-references";
import { getPublishedPriceReferences } from "@/lib/published-references";

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ lang?: string; place?: string; category?: string; q?: string }> }) {
  const params = await searchParams;
  const language = getLanguage(params.lang); const t = getMessages(language);
  const selectedPlaceSlug = params.place ?? await readSelectedPlace();
  const places = await getPlaces();
  const activePlaceSlug = selectedPlaceSlug ?? (places.length === 1 ? places[0].slug : undefined);
  const [snapshots] = await Promise.all([getSnapshots(activePlaceSlug, params.category, params.q)]);
  const place = places.find((entry) => entry.slug === activePlaceSlug);
  const referencePlace = activePlaceSlug;
  const publishedReferences = referencePlace ? await getPublishedPriceReferences(referencePlace, params.category) : [];
  return <SiteShell language={language} places={places} selectedPlaceSlug={activePlaceSlug}>
    <section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">{language === "ta" ? "வெளிப்படையான உள்ளூர் தகவல்" : "Local information, clearly compared"}</p><h1>{t.browseTitle}</h1><p>{place ? `${place.name} · ` : ""}{t.howBody}</p></div></section>
    <section className="page-content">
      <Link className="back-link" href={`/?lang=${language}`}><ArrowLeft size={15} />{t.backHome}</Link>
      <form className="explore-filters" action="/explore" method="get">
        <input type="hidden" name="lang" value={language} />
        <label>{t.searchLabel}<input type="search" name="q" placeholder={t.searchPlaceholder} defaultValue={params.q ?? ""} maxLength={80} /></label>
        <label>{t.destination}<select name="place" defaultValue={activePlaceSlug ?? ""}><option value="">{t.chooseDestination}</option>{places.map((entry) => <option key={entry.id} value={entry.slug}>{entry.name}</option>)}</select></label>
        <label>{t.categoryLabel}<select name="category" defaultValue={params.category ?? ""}><option value="">{language === "ta" ? "அனைத்து வகைகளும்" : "All categories"}</option><option value="stay">{t.stay}</option><option value="travel">{t.travel}</option><option value="food">{t.food}</option></select></label>
        <button className="button button-primary" type="submit">{language === "ta" ? "வடிகட்டு" : "Apply filters"}<ArrowRight size={16} /></button>
      </form>
      {place && <PriceRealtimeRefresh placeId={place.id} />}
      {snapshots.length ? <div className="price-list explore-results">{snapshots.map((row) => <article className="price-row" key={row.id}>
        <div className="price-row-title"><span className="verified-mark"><ShieldCheck size={16} /></span><div><h3>{language === "ta" && row.item_name_ta ? row.item_name_ta : row.item_name}</h3><p>{place?.name ?? "India"} · {row.unit_label}</p></div></div>
        <div className="price-row-range"><span>₹{Number(row.p25).toLocaleString("en-IN")}</span><strong>₹{Number(row.p50).toLocaleString("en-IN")}</strong><span>₹{Number(row.p75).toLocaleString("en-IN")}</span></div>
        <small>{row.unique_contributors} {language === "ta" ? "பங்களிப்பாளர்கள்" : "contributors"}{row.last_observed_on && <> · {t.observedAsOf} {new Date(`${row.last_observed_on}T00:00:00`).toLocaleDateString(language === "ta" ? "ta-IN" : "en-IN", { dateStyle: "medium" })}</>}</small>
      </article>)}</div> : <div className="empty-state"><div className="empty-symbol"><ShieldCheck size={22} /></div><div><h3>{t.noPrices}</h3><p>{t.noPricesBody}</p>{places.length === 0 && <small>{t.catalogPending}</small>}</div></div>}
      <PublishedPriceReferences prices={publishedReferences} language={language} />
    </section>
  </SiteShell>;
}
