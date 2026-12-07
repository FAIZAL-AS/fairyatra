"use client";

import { useState } from "react";
import { ArrowRight, BadgeCheck, CircleAlert, LoaderCircle } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";
import type { CatalogItem, Place } from "@/lib/catalog";
import type { PriceRange, PriceVerdict } from "@/lib/pricing";

type Result = { verdict: PriceVerdict; range?: PriceRange; message?: string };

export function PriceCheckForm({ language, places, items, selectedPlaceSlug }: { language: Language; places: Place[]; items: CatalogItem[]; selectedPlaceSlug?: string }) {
  const t = getMessages(language);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [category, setCategory] = useState("");
  const [selectedItem, setSelectedItem] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setResult(null); setPending(true);
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    if (!form.get("category") || !String(form.get("item") ?? "").trim()) { setError(t.enterItem); setPending(false); return; }
    if (!Number.isFinite(amount) || amount <= 0) { setError(t.enterAmount); setPending(false); return; }
    try {
      const response = await fetch("/api/price-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const payload = await response.json() as Result & { error?: string };
      if (!response.ok) throw new Error(payload.error || t.catalogPending);
      setResult(payload);
    } catch (caught) { setError(caught instanceof Error ? caught.message : t.errorTitle); }
    finally { setPending(false); }
  }

  const verdictCopy: Record<PriceVerdict, string> = { below: t.lower, typical: t.within, above: t.higher, insufficient: t.notEnough };
  return (
    <div className="checker-panel">
      <form className="check-form" onSubmit={submit}>
        <label>{t.destination}
          <select name="placeSlug" defaultValue={selectedPlaceSlug ?? ""} required>
            <option value="" disabled>{t.chooseDestination}</option>
            {places.map((place) => <option key={place.id} value={place.slug}>{place.name}</option>)}
          </select>
        </label>
        <label>{t.categoryLabel}
          <select name="category" value={category} onChange={(event) => { setCategory(event.target.value); setSelectedItem(""); }} required>
            <option value="" disabled>{t.selectCategory}</option>
            <option value="stay">{t.stay}</option><option value="travel">{t.travel}</option><option value="food">{t.food}</option>
          </select>
        </label>
        <label>{t.itemLabel}<select name="item" value={selectedItem} onChange={(event) => setSelectedItem(event.target.value)} required>
          <option value="" disabled>{t.enterItem}</option>{items.filter((item) => item.category_slug === category).map((item) => <option key={item.id} value={item.slug}>{language === "ta" && item.name_ta ? item.name_ta : item.name}</option>)}
        </select></label>
        <label>{t.quotedPrice}<input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="0.00" required /></label>
        <label>{t.unitLabel}<input name="unit" placeholder="e.g. per ride, per night, per serving" maxLength={50} required /></label>
        <label className="field-wide">{t.conditionLabel}<input name="conditions" placeholder={t.conditionHint} maxLength={240} minLength={3} required /></label>
        <button className="button button-primary field-wide" type="submit" disabled={pending || places.length === 0}>
          {pending ? <LoaderCircle className="spin" size={17} /> : <>{t.checkNow}<ArrowRight size={17} /></>}
        </button>
      </form>
      {places.length === 0 && <p className="form-note">{t.locationNotice} {t.catalogPending}</p>}
      {error && <p className="form-error" role="alert"><CircleAlert size={17} />{error}</p>}
      {result && <section className={`check-result result-${result.verdict}`} aria-live="polite">
        <div className="result-heading"><BadgeCheck size={21} /><h3>{verdictCopy[result.verdict]}</h3></div>
        {result.range ? <>
          <p className="range-line"><span>₹{result.range.p25.toLocaleString("en-IN")}</span><strong>₹{result.range.median.toLocaleString("en-IN")}</strong><span>₹{result.range.p75.toLocaleString("en-IN")}</span></p>
          <p className="range-caption">P25 · median · P75 · {result.range.contributorCount} {language === "ta" ? "தனித்த பங்களிப்பாளர்கள்" : "independent contributors"}</p>
        </> : <p>{t.notEnoughBody}</p>}
        <p className="result-context">{t.resultContext}</p>
      </section>}
    </div>
  );
}
