"use client";

import Script from "next/script";
import { useState } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";
import type { CatalogItem, Place } from "@/lib/catalog";

export function ReportForm({ language, places, items, selectedPlaceSlug, turnstileSiteKey }: { language: Language; places: Place[]; items: CatalogItem[]; selectedPlaceSlug?: string; turnstileSiteKey?: string }) {
  const t = getMessages(language);
  const [pending, setPending] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState(false);
  const [category, setCategory] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formElement = event.currentTarget; setError(""); setSuccess(false); setPending(true);
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/reports", { method: "POST", body: form });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? t.errorTitle);
      setSuccess(true); formElement.reset(); setCategory("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : t.errorTitle); }
    finally { setPending(false); }
  }
  return <div className="form-panel">
    {turnstileSiteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}
    <form className="report-form" onSubmit={submit}>
      <label>{t.destination}<select name="placeSlug" defaultValue={selectedPlaceSlug ?? ""} required><option value="" disabled>{t.chooseDestination}</option>{places.map((place) => <option key={place.id} value={place.slug}>{place.name}</option>)}</select></label>
      <label>{t.locality}<input name="locality" maxLength={120} placeholder={language === "ta" ? "பகுதி" : "e.g. town centre"} /></label>
      <label>{t.categoryLabel}<select name="category" value={category} onChange={(event) => setCategory(event.target.value)} required><option value="" disabled>{t.selectCategory}</option><option value="stay">{t.stay}</option><option value="travel">{t.travel}</option><option value="food">{t.food}</option></select></label>
      <label>{t.itemLabel}<select name="itemSlug" defaultValue="" required><option value="" disabled>{t.enterItem}</option>{items.filter((item) => item.category_slug === category).map((item) => <option key={item.id} value={item.slug}>{language === "ta" && item.name_ta ? item.name_ta : item.name}</option>)}</select></label>
      <label>{t.amount}<input name="amount" type="number" min="0.01" max="10000000" step="0.01" inputMode="decimal" required /></label>
      <label>{t.unitLabel}<input name="unit" maxLength={50} required placeholder={language === "ta" ? "ஒவ்வொரு பயணம் / இரவு / உணவு" : "per ride, per night, per serving"} /></label>
      <label>{t.date}<input name="observedOn" type="date" max={new Date().toISOString().slice(0, 10)} required /></label>
      <label className="field-wide">{t.conditionLabel}<input name="conditions" maxLength={240} minLength={3} required placeholder={t.conditionHint} /></label>
      <label className="field-wide">{t.description}<textarea name="description" maxLength={1000} placeholder={language === "ta" ? "ஒப்பீட்டிற்கு உதவும் விவரங்கள்" : "Details that help us compare like with like"} /></label>
      <label className="field-wide">{language === "ta" ? "ரசீது புகைப்படம் (விருப்பம்)" : "Receipt photo (optional)"}<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp" /><span className="form-help">{language === "ta" ? "JPEG, PNG அல்லது WebP · 5 MB வரை · தனிப்பட்ட சேமிப்பு" : "JPEG, PNG or WebP · up to 5 MB · stored privately"}</span></label>
      <div className="field-wide captcha-slot">{turnstileSiteKey ? <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-theme="light" /> : t.missingConfig}</div>
      <p className="field-wide form-help">{t.reportIntro}</p>
      <button className="button button-primary field-wide" type="submit" disabled={pending || places.length === 0 || !turnstileSiteKey}>{pending ? <><LoaderCircle size={16} className="spin" />{t.loading}</> : t.submitReport}</button>
    </form>
    {success && <p className="auth-status" role="status">{t.submitted}</p>}
    {error && <p className="form-error" role="alert"><CircleAlert size={16} />{error}</p>}
  </div>;
}
