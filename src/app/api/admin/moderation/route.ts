import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({ reportId: z.string().uuid(), decision: z.enum(["approved", "rejected"]), reason: z.string().trim().max(1000).optional().default("") });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid moderation request." }, { status: 400 });
  const userClient = await createSupabaseServerClient();
  const { data: { user } } = userClient ? await userClient.auth.getUser() : { data: { user: null } };
  if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  const { data: role } = await admin.from("user_roles").select("role").eq("user_id", user.id).in("role", ["admin", "moderator"]).maybeSingle();
  if (!role) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  if (parsed.data.decision === "rejected" && parsed.data.reason.length < 3) return NextResponse.json({ error: "Add a short reason before rejecting this report." }, { status: 400 });
  const { data, error } = await admin.rpc("moderate_price_report", {
    p_report_id: parsed.data.reportId, p_actor_id: user.id, p_decision: parsed.data.decision, p_reason: parsed.data.reason,
  });
  if (error) return NextResponse.json({ error: "This report could not be moderated. It may already have been reviewed." }, { status: 409 });
  return NextResponse.json({ ok: true, snapshotId: data });
}
