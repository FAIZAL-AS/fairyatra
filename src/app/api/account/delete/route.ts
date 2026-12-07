import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({ confirmation: z.literal("DELETE") });
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Type DELETE to confirm account removal." }, { status: 400 });
  const userClient = await createSupabaseServerClient();
  const { data: { user } } = userClient ? await userClient.auth.getUser() : { data: { user: null } };
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "Account removal is not configured." }, { status: 503 });
  const { data: reports, error: lookupError } = await admin.from("price_reports").select("receipt_path").eq("contributor_id", user.id).not("receipt_path", "is", null).limit(1000);
  if (lookupError) return NextResponse.json({ error: "Could not prepare account removal." }, { status: 500 });
  const paths = (reports ?? []).map((row) => row.receipt_path).filter((path): path is string => Boolean(path));
  if (paths.length) {
    const { error } = await admin.storage.from("receipts").remove(paths);
    if (error) return NextResponse.json({ error: "Private receipt files could not be removed. No account changes were made." }, { status: 500 });
  }
  const { error: clearError } = await admin.from("price_reports").update({ receipt_path: null }).eq("contributor_id", user.id);
  if (clearError) return NextResponse.json({ error: "Account reports could not be prepared for removal." }, { status: 500 });
  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) return NextResponse.json({ error: "The account could not be removed. Contact the project administrator." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
