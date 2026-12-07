import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { ReportForm } from "@/components/report-form";
import { AccountActions } from "@/components/account-actions";
import { SiteShell } from "@/components/site-shell";
import { getCatalogItems, getPlaces, readSelectedPlace } from "@/lib/catalog";
import { getLanguage, getMessages } from "@/lib/i18n";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const language = getLanguage((await searchParams).lang); const t = getMessages(language);
  const [places, items, supabase, selectedPlaceSlug] = await Promise.all([getPlaces(), getCatalogItems(), createSupabaseServerClient(), readSelectedPlace()]);
  const { data: { user } = { user: null } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  return <SiteShell language={language} places={places}>
    <section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">{language === "ta" ? "சமூகப் பங்களிப்பு" : "A community built on real reports"}</p><h1>{t.reportTitle}</h1><p>{t.reportIntro}</p></div></section>
    <section className="page-content"><Link className="back-link" href={`/?lang=${language}`}><ArrowLeft size={15} />{t.backHome}</Link>
      {user ? <><ReportForm language={language} places={places} items={items} selectedPlaceSlug={selectedPlaceSlug} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /><AccountActions language={language} /></> : <div className="content-panel sign-in-callout"><span className="empty-symbol"><LockKeyhole size={20} /></span><div><h2>{t.navSignIn}</h2><p>{t.reportSignedIn}</p><Link className="button button-primary" href={`/sign-in?lang=${language}&next=%2Freport`}>{t.navSignIn}</Link></div></div>}
    </section>
  </SiteShell>;
}
