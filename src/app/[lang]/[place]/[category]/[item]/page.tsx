import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarClock, Users } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { getOfficialPrices, getPlaces, getSnapshots } from "@/lib/catalog";
import { getLanguage, getMessages } from "@/lib/i18n";

export default async function ItemPage({ params }: { params: Promise<{ lang: string; place: string; category: string; item: string }> }) {
  const route = await params; const language = getLanguage(route.lang); const t = getMessages(language);
  const [places, snapshots, officialPrices] = await Promise.all([getPlaces(), getSnapshots(route.place, route.category), getOfficialPrices(route.place, route.category, route.item)]);
  const place = places.find((entry) => entry.slug === route.place); const snapshot = snapshots.find((row) => row.item_slug === route.item);
  if (!place) return <SiteShell language={language} places={places} selectedPlaceSlug={route.place}><section className="page-content"><h1>{t.placeUnavailable}</h1><Link className="back-link" href={`/?lang=${language}`}>{t.backHome}</Link></section></SiteShell>;
  return <SiteShell language={language} places={places} selectedPlaceSlug={route.place}>
    <section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">{place.name} · {route.category}</p><h1>{snapshot?.item_name ?? route.item.replaceAll("-", " ")}</h1><p>{snapshot ? `${snapshot.unit_label} · ${t.howBody}` : t.noRange}</p></div></section>
    <section className="page-content"><Link className="back-link" href={`/${language}/${place.slug}/${route.category}`}><ArrowLeft size={15} />{t.backHome}</Link>
      {snapshot ? <article className="item-detail-panel">
        <div className="item-price-head"><span><BadgeCheck size={18} />{language === "ta" ? "சமூக விலை வரம்பு" : "Community price range"}</span><small>{snapshot.unit_label}</small></div>
        <div className="range-display"><div><small>{language === "ta" ? "குறைந்த வழக்கமான விலை · P25" : "Lower typical · P25"}</small><strong>₹{Number(snapshot.p25).toLocaleString("en-IN")}</strong></div><div className="range-median"><small>{language === "ta" ? "நடுத்தர விலை · P50" : "Median · P50"}</small><strong>₹{Number(snapshot.p50).toLocaleString("en-IN")}</strong></div><div><small>{language === "ta" ? "மேல் வழக்கமான விலை · P75" : "Upper typical · P75"}</small><strong>₹{Number(snapshot.p75).toLocaleString("en-IN")}</strong></div></div>
        <div className="item-meta"><span><Users size={16} />{snapshot.unique_contributors} {language === "ta" ? "தனித்த பங்களிப்பாளர்கள்" : "independent contributors"}</span><span><CalendarClock size={16} />{t.observedAsOf} {snapshot.last_observed_on ? new Date(`${snapshot.last_observed_on}T00:00:00`).toLocaleDateString(language === "ta" ? "ta-IN" : "en-IN", { dateStyle: "medium" }) : "—"}</span><span><BadgeCheck size={16} />{snapshot.source_summary}</span></div>
        <p className="item-comparison-note">{language === "ta" ? "இந்த வரம்பு அதே அலகு மற்றும் ஒப்பீட்டு நிபந்தனைகளுக்கான அங்கீகரிக்கப்பட்ட அறிக்கைகளிலிருந்து கணக்கிடப்பட்டது." : "This range uses approved reports for the same unit and comparison conditions. It is a guide, not a guaranteed quote."}{snapshot.comparison_conditions && ` · ${snapshot.comparison_conditions}`}</p>
      </article> : <div className="empty-state"><span className="empty-symbol"><BadgeCheck size={20} /></span><div><h3>{t.noRange}</h3><p>{t.noPricesBody}</p></div></div>}
      {officialPrices.length > 0 && <section className="official-price-section"><h2>{language === "ta" ? "அதிகாரப்பூர்வமாக வெளியிடப்பட்ட கட்டணம்" : "Officially published fares"}</h2>{officialPrices.map((fare) => <article className="official-price-row" key={fare.id}><div><strong>{fare.source_name}</strong><small>{fare.unit_label} · {language === "ta" ? "அமலாகும் தேதி" : "Effective"} {new Date(`${fare.effective_date}T00:00:00`).toLocaleDateString(language === "ta" ? "ta-IN" : "en-IN", { dateStyle: "medium" })}</small></div><b>₹{fare.amount.toLocaleString("en-IN")}</b>{fare.source_url && <a href={fare.source_url} rel="noreferrer" target="_blank">{language === "ta" ? "ஆதாரம்" : "Source"}</a>}</article>)}</section>}
    </section>
  </SiteShell>;
}
