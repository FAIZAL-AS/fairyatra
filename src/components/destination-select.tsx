"use client";

import { useRouter } from "next/navigation";
import type { Place } from "@/lib/catalog";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";

export function DestinationSelect({ places, language, selectedPlaceSlug }: { places: Place[]; language: Language; selectedPlaceSlug?: string }) {
  const router = useRouter();
  const t = getMessages(language);
  return <label className="destination-compact">
    <span className="sr-only">{t.destination}</span>
    <select aria-label={t.destination} value={selectedPlaceSlug ?? ""} onChange={(event) => {
      if (event.target.value) {
        document.cookie = `fy-place=${encodeURIComponent(event.target.value)}; Path=/; Max-Age=2592000; SameSite=Lax`;
        router.push(`/explore?place=${encodeURIComponent(event.target.value)}&lang=${language}`);
      }
    }}>
      <option value="">{t.chooseDestination}</option>
      {places.map((place) => <option key={place.id} value={place.slug}>{place.name}</option>)}
    </select>
  </label>;
}
