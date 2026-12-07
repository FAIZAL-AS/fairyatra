import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !provided || !timingSafeEqual(createHash("sha256").update(provided).digest(), createHash("sha256").update(secret).digest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  const startedAt = new Date().toISOString();
  const { data, error } = await admin.rpc("refresh_price_snapshots");
  if (error) {
    await admin.from("audit_logs").insert({ action: "snapshot.daily_refresh.failed", target_table: "price_snapshots", target_id: "all", metadata: { started_at: startedAt, message: "Snapshot refresh failed" } });
    return NextResponse.json({ error: "Snapshot refresh failed" }, { status: 500 });
  }
  const cutoff = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data: oldReceipts } = await admin.from("price_reports").select("id,receipt_path").in("status", ["approved", "rejected"]).lt("reviewed_at", cutoff).not("receipt_path", "is", null).limit(100);
  let receiptsPurged = 0;
  if (oldReceipts?.length) {
    const paths = oldReceipts.map((report) => report.receipt_path).filter((path): path is string => Boolean(path));
    const { error: storageError } = await admin.storage.from("receipts").remove(paths);
    if (storageError) return NextResponse.json({ error: "Prices refreshed, but private receipt cleanup failed." }, { status: 500 });
    const { error: updateError } = await admin.from("price_reports").update({ receipt_path: null }).in("id", oldReceipts.map((report) => report.id));
    if (updateError) return NextResponse.json({ error: "Prices refreshed, but receipt metadata cleanup failed." }, { status: 500 });
    receiptsPurged = paths.length;
  }
  await admin.from("audit_logs").insert({ action: "snapshot.daily_refresh.completed", target_table: "price_snapshots", target_id: "all", metadata: { groups_recalculated: data, receipts_purged: receiptsPurged, started_at: startedAt } });
  return NextResponse.json({ ok: true, groupsRecalculated: data, receiptsPurged, startedAt, completedAt: new Date().toISOString() });
}
