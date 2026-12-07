import Link from "next/link";
import { Compass, Search, Send, House } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import type { Place } from "@/lib/catalog";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";
import { readSelectedPlace } from "@/lib/catalog";

export async function SiteShell({ language, places, children }: { language: Language; places?: Place[]; children: React.ReactNode }) {
  const t = getMessages(language);
  const selectedPlaceSlug = await readSelectedPlace();
  return <>
    <SiteHeader language={language} places={places} selectedPlaceSlug={selectedPlaceSlug} />
    <main>{children}</main>
    <footer className="site-footer">
      <div className="footer-inner">
        <Link className="brand footer-brand" href={`/?lang=${language}`}><span className="brand-mark"><Compass size={18} /></span>FairYatra</Link>
        <p>{t.heroBody}</p>
        <nav aria-label="Footer"><Link href={`/about?lang=${language}`}>{t.footerAbout}</Link><Link href={`/privacy?lang=${language}`}>{t.privacy}</Link><Link href={`/about?lang=${language}#methodology`}>{t.methodology}</Link></nav>
        <small>© {new Date().getFullYear()} FairYatra · {language === "ta" ? "தமிழ்நாடு, இந்தியா" : "India"}</small>
      </div>
    </footer>
    <nav className="mobile-tabbar" aria-label="Quick navigation">
      <Link href={`/?lang=${language}`}><House size={19} /><span>{language === "ta" ? "முகப்பு" : "Home"}</span></Link>
      <Link href={`/explore?lang=${language}`}><Compass size={19} /><span>{t.navExplore}</span></Link>
      <Link href={`/check?lang=${language}`}><Search size={19} /><span>{t.navCheck}</span></Link>
      <Link href={`/report?lang=${language}`}><Send size={19} /><span>{t.navReport}</span></Link>
    </nav>
  </>;
}
