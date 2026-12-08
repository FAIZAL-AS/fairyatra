import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { getPlaces, getSnapshots } from "@/lib/catalog";
import { getLanguage, getMessages } from "@/lib/i18n";
import { getPublishedPriceReferences } from "@/lib/published-references";
import { PublishedPriceReferences } from "@/components/published-price-references";

const validCategories = ["stay", "travel", "food"] as const;
export default async function CategoryPage({ params }: { params: Promise<{ lang: string; place: string; category: string }> }) {
  const route = await params; const language = getLanguage(route.lang); const t = getMessages(language);
  const [places, rows] = await Promise.all([getPlaces(), getSnapshots(route.place, route.category)]);
  const publishedReferences = await getPublishedPriceReferences(route.place, route.category);
  const place = places.find((entry) => entry.slug === route.place);
  const categoryTitle = route.category === "stay" ? t.stay : route.category === "travel" ? t.travel : route.category === "food" ? t.food : null;
  if (!place || !validCategories.includes(route.category as typeof validCategories[number]) || !categoryTitle) {
    return <SiteShell language={language} places={places} selectedPlaceSlug={route.place}><section className="page-content"><h1>{t.placeUnavailable}</h1><Link className="back-link" href={`/?lang=${language}`}>{t.backHome}</Link></section></SiteShell>;
  }
  return <SiteShell language={language} places={places} selectedPlaceSlug={route.place}>
    <section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">{place.name} · FairYatra</p><h1>{categoryTitle}</h1><p>{t.howBody}</p></div></section>
    <section className="page-content"><Link className="back-link" href={`/explore?place=${place.slug}&category=${route.category}&lang=${language}`}><ArrowLeft size={15} />{t.browseTitle}</Link>
      {rows.length ? <div className="price-list">{rows.map((row) => <Link className="price-row price-row-link" href={`/${language}/${place.slug}/${route.category}/${row.item_slug}`} key={row.id}>
        <div className="price-row-title"><span className="verified-mark"><ShieldCheck size={16} /></span><div><h3>{language === "ta" && row.item_name_ta ? row.item_name_ta : row.item_name}</h3><p>{place.name} · {row.unit_label}</p></div></div>
        <div className="price-row-range"><span>₹{Number(row.p25).toLocaleString("en-IN")}</span><strong>₹{Number(row.p50).toLocaleString("en-IN")}</strong><span>₹{Number(row.p75).toLocaleString("en-IN")}</span></div>
        <small>{row.unique_contributors} {language === "ta" ? "பங்களிப்பாளர்கள்" : "contributors"}{row.last_observed_on && <> · {t.observedAsOf} {new Date(`${row.last_observed_on}T00:00:00`).toLocaleDateString(language === "ta" ? "ta-IN" : "en-IN", { dateStyle: "medium" })}</>}<ArrowRight size={13} /></small>
      </Link>)}</div> : <div className="empty-state"><span className="empty-symbol"><ShieldCheck size={20} /></span><div><h3>{t.noPrices}</h3><p>{t.noPricesBody}</p></div></div>}
      <PublishedPriceReferences prices={publishedReferences} language={language} />
    </section>
  </SiteShell>;
}
