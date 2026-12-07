import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SignInForm } from "@/components/sign-in-form";
import { SiteShell } from "@/components/site-shell";
import { getLanguage, getMessages } from "@/lib/i18n";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ lang?: string; next?: string }> }) {
  const params = await searchParams; const language = getLanguage(params.lang); const t = getMessages(language);
  const nextPath = params.next === "/admin" ? "/admin" : "/report";
  return <SiteShell language={language}><section className="page-intro"><div className="page-intro-inner"><p className="section-kicker">{language === "ta" ? "உங்கள் கணக்கு" : "Your FairYatra account"}</p><h1>{t.signInTitle}</h1><p>{language === "ta" ? "பாதுகாப்பான மின்னஞ்சல் இணைப்பின் மூலம் தொடரவும்." : "Continue with a secure email sign-in link."}</p></div></section>
    <section className="page-content"><Link className="back-link" href={`/?lang=${language}`}><ArrowLeft size={15} />{t.backHome}</Link><SignInForm language={language} nextPath={nextPath} /></section></SiteShell>;
}
