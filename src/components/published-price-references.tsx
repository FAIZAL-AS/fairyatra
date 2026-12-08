import { ExternalLink, Clock3 } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";
import type { PublishedPriceReference } from "@/lib/published-references";

export function PublishedPriceReferences({ prices, language }: { prices: PublishedPriceReference[]; language: Language }) {
  if (prices.length === 0) return null;
  const t = getMessages(language);
  return <section className="published-price-section" aria-labelledby="published-price-heading">
    <div className="published-price-heading">
      <div><p className="section-kicker">Source-linked references</p><h2 id="published-price-heading">{t.publishedPriceTitle}</h2><p>{t.publishedPriceNote}</p></div>
    </div>
    <div className="published-price-grid">
      {prices.map((price) => <article className="published-price-card" key={price.id}>
        <p className="published-provider">{price.provider}</p>
        <h3>{price.item}</h3>
        <span className="published-kind">{price.kind === "starting" ? t.referenceStarting : t.referenceMenu}</span>
        <p className="published-amount"><span>{"\u20b9"}</span>{price.amount.toLocaleString("en-IN")}</p>
        <p className="published-unit">{price.unit}</p>
        <p className="published-checked"><Clock3 size={14} />{t.sourceChecked} {new Date(price.checkedAt).toLocaleString(language === "ta" ? "ta-IN" : "en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</p>
        <a className="published-source" href={price.sourceUrl} target="_blank" rel="noopener noreferrer">{t.sourceLabel}<ExternalLink size={14} /></a>
      </article>)}
    </div>
  </section>;
}
