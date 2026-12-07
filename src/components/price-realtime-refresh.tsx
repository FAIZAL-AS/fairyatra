"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

export function PriceRealtimeRefresh({ placeId }: { placeId: string }) {
  const router = useRouter();
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key || !placeId) return;
    const supabase = createBrowserClient(url, key);
    const channel = supabase.channel(`public-prices-${placeId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "price_snapshots", filter: `place_id=eq.${placeId}` }, () => router.refresh())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [placeId, router]);
  return null;
}
