import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PriceCheckForm } from "@/components/price-check-form";
import { SiteShell } from "@/components/site-shell";
import { getCatalogItems, getPlaces, readSelectedPlace } from "@/lib/catalog";
import { getLanguage, getMessages } from "@/lib/i18n";

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const language = getLanguage((await searchParams).lang); const t = getMessages(language); const [places, items, selectedPlaceSlug] = await Promise.all([getPlaces(), getCatalogItems(), readSelectedPlace()]);
  return <SiteShell language={language} places={places}>
    <section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">{language === "ta" ? "ஒரு எளிய விலை ஒப்பீடு" : "A little more confidence before you decide"}</p><h1>{t.checkerTitle}</h1><p>{t.checkerBody}</p></div></section>
    <section className="page-content"><Link className="back-link" href={`/?lang=${language}`}><ArrowLeft size={15} />{t.backHome}</Link><PriceCheckForm language={language} places={places} items={items} selectedPlaceSlug={selectedPlaceSlug} /></section>
  </SiteShell>;
}
