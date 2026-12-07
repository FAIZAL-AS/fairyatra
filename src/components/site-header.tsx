import Link from "next/link";
import { Compass, Languages, ShieldCheck } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";
import type { Place } from "@/lib/catalog";
import { DestinationSelect } from "@/components/destination-select";

export function SiteHeader({ language, places = [], selectedPlaceSlug }: { language: Language; places?: Place[]; selectedPlaceSlug?: string }) {
  const t = getMessages(language);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href={`/?lang=${language}`} aria-label="FairYatra home">
          <span className="brand-mark"><Compass size={21} strokeWidth={1.8} /></span>
          <span>Fair<span className="brand-light">Yatra</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href={`/explore?lang=${language}`}>{t.navExplore}</Link>
          <Link href={`/check?lang=${language}`}>{t.navCheck}</Link>
          <Link href={`/report?lang=${language}`}>{t.navReport}</Link>
        </nav>
        <div className="header-actions">
          <DestinationSelect places={places} language={language} selectedPlaceSlug={selectedPlaceSlug} />
          <Link className="language-toggle" href={`/?lang=${language === "en" ? "ta" : "en"}`} aria-label={language === "en" ? "தமிழுக்கு மாறவும்" : "Switch to English"}>
            <Languages size={16} /><span>{language === "en" ? "தமிழ்" : "English"}</span>
          </Link>
          <Link className="signin-link" href={`/sign-in?lang=${language}`}><ShieldCheck size={16} /><span>{t.navSignIn}</span></Link>
        </div>
      </div>
    </header>
  );
}
