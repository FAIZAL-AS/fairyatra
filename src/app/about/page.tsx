import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { getLanguage, getMessages } from "@/lib/i18n";

export default async function AboutPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const language = getLanguage((await searchParams).lang); const t = getMessages(language);
  return <SiteShell language={language}><section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">FairYatra</p><h1>{t.aboutTitle}</h1><p>{t.aboutText}</p></div></section>
    <section className="page-content"><Link className="back-link" href={`/?lang=${language}`}><ArrowLeft size={15} />{t.backHome}</Link><article className="content-panel" id="methodology"><h2>{t.methodology}</h2><p>{language === "ta" ? "ஒப்பிடத்தக்க அறிக்கைகள் ஒரே இடம், வகை, பொருள், அலகு மற்றும் நிபந்தனைகளுடன் குழுவாக்கப்படுகின்றன. ஒவ்வொரு அறிக்கையும் மதிப்பாய்வுக்குப் பிறகே கணக்கில் சேரும்." : "Comparable reports are grouped by destination, category, item, unit and comparison conditions. Reports contribute only after moderation."}</p><p>{language === "ta" ? "P25, P50 (நடுத்தரம்), P75 ஆகியவை 25, 50, 75 சதவீத நிலைகளைச் சுட்டுகின்றன. குறைந்தது ஐந்து தனித்த பங்களிப்பாளர்களும், அந்த வகைக்கான புதுப்பிப்பு காலத்திற்குள் உள்ள அறிக்கைகளும் தேவை." : "P25, P50 (the median) and P75 are the 25th, 50th and 75th percentiles. A public range requires at least five unique contributors and reports inside the category's recency window."}</p><p>{language === "ta" ? "விலை வேறுபாடுகள் பருவம், தூரம், போக்குவரத்து, வசதி அல்லது சேவைத் தரம் போன்ற காரணங்களால் இருக்கலாம். உயர்ந்த விலை மட்டும் தவறான செயலைக் குறிக்காது." : "Prices can vary with season, distance, traffic, facilities and service quality. A higher quote by itself does not indicate wrongdoing."}</p></article></section>
  </SiteShell>;
}
