import Link from "next/link";
import { ArrowRight, BedDouble, Coffee, MapPin, Search, ShieldCheck, TrainFront } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { PublishedPriceReferences } from "@/components/published-price-references";
import { getPlaces, getSnapshots, readSelectedPlace } from "@/lib/catalog";
import { getLanguage, getMessages } from "@/lib/i18n";
import { getPublishedPriceReferences } from "@/lib/published-references";

export default async function Home({ searchParams }: { searchParams: Promise<{ lang?: string; place?: string; signedOut?: string; accountDeleted?: string }> }) {
  const params = await searchParams;
  const language = getLanguage(params.lang);
  const t = getMessages(language);
  const selectedPlaceSlug = params.place ?? await readSelectedPlace();
  const places = await getPlaces();
  const activePlaceSlug = selectedPlaceSlug ?? (places.length === 1 ? places[0].slug : undefined);
  const [snapshots] = await Promise.all([getSnapshots(activePlaceSlug)]);
  const chosenPlace = places.find((place) => place.slug === activePlaceSlug);
  const referencePlace = activePlaceSlug;
  const publishedReferences = referencePlace ? await getPublishedPriceReferences(referencePlace) : [];
  const categories = [
    { slug: "stay", title: t.stay, text: language === "ta" ? "அறைகள், தங்கும் விடுதிகள், ஹோம்ஸ்டே" : "Rooms, hotels and homestays", icon: BedDouble, className: "category-sage" },
    { slug: "travel", title: t.travel, text: language === "ta" ? "ஆட்டோ, டாக்சி, உள்ளூர் பயணம்" : "Autos, taxis and local rides", icon: TrainFront, className: "category-cream" },
    { slug: "food", title: t.food, text: language === "ta" ? "உணவு, பானம், உள்ளூர் சுவைகள்" : "Meals, drinks and local favourites", icon: Coffee, className: "category-rose" },
  ];
  return <SiteShell language={language} places={places} selectedPlaceSlug={activePlaceSlug}>
    <section className="hero-section">
      <div className="hero-inner">
        <div className="hero-copy">
          {(params.signedOut === "1" || params.accountDeleted === "1") && <p className="success-banner" role="status">{params.accountDeleted === "1" ? t.accountDeleted : t.signedOut}</p>}
          <div className="eyebrow"><span className="eyebrow-dot" />{t.eyebrow}</div>
          <h1>{t.heroTitle}</h1>
          <p className="hero-description">{t.heroBody}</p>
          <div className="hero-actions">
            <Link className="button button-primary" href={`/check?lang=${language}`}>{t.checkPrice}<ArrowRight size={17} /></Link>
            <Link className="text-link" href={`/explore?lang=${language}`}>{t.browse}<ArrowRight size={16} /></Link>
          </div>
          <form className="hero-search" action="/explore" role="search">
            <label className="sr-only" htmlFor="hero-search">{t.searchLabel}</label>
            <input id="hero-search" type="search" name="q" placeholder={t.searchPlaceholder} maxLength={80} />
            <input type="hidden" name="lang" value={language} />
            {activePlaceSlug && <input type="hidden" name="place" value={activePlaceSlug} />}
            <button type="submit" aria-label={t.searchAction}><Search size={18} /></button>
          </form>
          <div className="hero-trust"><ShieldCheck size={17} /><span>{language === "ta" ? "மதிப்பாய்வு செய்யப்பட்ட அறிக்கைகள் · தெளிவான முறை" : "Reviewed reports · transparent methodology"}</span></div>
        </div>
        <div className="hero-art" aria-label="Illustration of a quiet hill station landscape" role="img">
          <div className="art-sun" />
          <div className="art-cloud art-cloud-one" /><div className="art-cloud art-cloud-two" />
          <svg className="art-hills" viewBox="0 0 680 380" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
            <path d="M0 199 103 119l50 40 126-111 86 81 71-52 102 98 54-27 88 78v154H0Z" fill="#b8cdb8" />
            <path d="m0 235 105-57 59 46 117-74 92 62 91-86 80 65 58-30 78 59v160H0Z" fill="#789a7f" />
            <path d="m0 277 107-44 84 47 104-69 92 61 109-60 83 55 101-45v139H0Z" fill="#315b46" />
            <path d="m276 272 29-19 33 8 26 34h-93Zm181-15 37-20 32 4 22 34h-103Z" fill="#f2ead8" opacity=".9" />
            <path d="M0 330c133-38 236 23 341-2s201-31 339 13v39H0Z" fill="#e4dfca" />
          </svg>
          <div className="art-caption"><MapPin size={14} />{chosenPlace?.name ?? "Tamil Nadu · India"}</div>
          <div className="art-label"><span className="art-label-dot" />{language === "ta" ? "உள்ளூர் அறிவு. தெளிவான தேர்வு." : "Local knowledge. Clear choices."}</div>
        </div>
      </div>
    </section>

    <section className="content-section categories-section">
      <div className="section-heading"><div><p className="section-kicker">{language === "ta" ? "எளிதாகத் தொடங்குங்கள்" : "A good place to start"}</p><h2>{t.categoriesTitle}</h2><p>{t.categoriesBody}</p></div></div>
      <div className="category-grid">
        {categories.map(({ slug, title, text, icon: Icon, className }) => <Link className={`category-card ${className}`} key={slug} href={`/explore?category=${slug}&lang=${language}`}>
          <span className="category-icon"><Icon size={22} strokeWidth={1.8} /></span><ArrowRight className="category-arrow" size={18} />
          <h3>{title}</h3><p>{text}</p>
        </Link>)}
      </div>
    </section>

    <section className="recent-section">
      <div className="content-section recent-inner">
        <div className="section-heading recent-heading"><div><p className="section-kicker">{language === "ta" ? "தரவு முதலில்" : "Evidence first"}</p><h2>{t.recentTitle}</h2></div><Link className="text-link" href={`/explore?lang=${language}`}>{t.browse}<ArrowRight size={16} /></Link></div>
        {snapshots.length ? <div className="price-list">{snapshots.map((row) => <article className="price-row" key={row.id}>
          <div className="price-row-title"><span className="verified-mark"><ShieldCheck size={16} /></span><div><h3>{language === "ta" && row.item_name_ta ? row.item_name_ta : row.item_name}</h3><p>{chosenPlace?.name ?? "India"} · {row.unit_label}</p></div></div>
          <div className="price-row-range"><span>₹{Number(row.p25).toLocaleString("en-IN")}</span><strong>₹{Number(row.p50).toLocaleString("en-IN")}</strong><span>₹{Number(row.p75).toLocaleString("en-IN")}</span></div>
          <small>{row.unique_contributors} {language === "ta" ? "பங்களிப்பாளர்கள்" : "contributors"}{row.last_observed_on && <> · {t.observedAsOf} {new Date(`${row.last_observed_on}T00:00:00`).toLocaleDateString(language === "ta" ? "ta-IN" : "en-IN", { dateStyle: "medium" })}</>}</small>
        </article>)}</div> : <div className="empty-state"><div className="empty-symbol"><ShieldCheck size={23} /></div><div><h3>{t.noPrices}</h3><p>{t.noPricesBody}</p>{places.length === 0 && <small>{t.locationNotice}</small>}</div></div>}
      </div>
    </section>

    <PublishedPriceReferences prices={publishedReferences} language={language} />

    <section className="method-section" id="methodology"><div className="method-inner">
      <div className="method-number">01 <span>/ 03</span></div><div><p className="section-kicker">{language === "ta" ? "வெளிப்படைத்தன்மையே அடித்தளம்" : "Trust is built into the method"}</p><h2>{t.howTitle}</h2><p>{t.howBody}</p></div><Link className="round-link" href={`/about?lang=${language}#methodology`} aria-label={t.methodology}><ArrowRight size={20} /></Link>
    </div></section>

    <section className="contribute-section"><div className="contribute-inner"><div><p className="section-kicker">{language === "ta" ? "சமூகத்துடன் உருவாக்கப்படுகிறது" : "Built with the community"}</p><h2>{t.contributeTitle}</h2><p>{t.contributeBody}</p></div><Link className="button button-light" href={`/report?lang=${language}`}>{t.reportCta}<ArrowRight size={17} /></Link></div></section>
  </SiteShell>;
}
