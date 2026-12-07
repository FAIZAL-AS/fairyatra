import { createHash } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function checkRateLimit(request: Request, scope: string, limit: number, windowSeconds: number) {
  const admin = createSupabaseAdminClient();
  if (!admin) return { allowed: false as const, configured: false as const };
  const headers = new Headers(request.headers);
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = headers.get("x-real-ip") ?? forwarded ?? "unknown";
  const digest = createHash("sha256").update(`${scope}:${address}`).digest("hex");
  const { data, error } = await admin.rpc("consume_rate_limit", {
    p_bucket_key: digest, p_window_seconds: windowSeconds, p_max_requests: limit,
  });
  return { allowed: !error && data === true, configured: true as const };
}
