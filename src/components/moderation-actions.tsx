"use client";

import { useState } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";

export function ModerationActions({ reportId }: { reportId: string }) {
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  async function decide(decision: "approved" | "rejected", form: HTMLFormElement) {
    setPending(true); setError("");
    const data = new FormData(form);
    try {
      const response = await fetch("/api/admin/moderation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reportId, decision, reason: data.get("reason") }) });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Action failed.");
      window.location.reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Action failed."); setPending(false); }
  }
  return <form className="moderation-actions" onSubmit={(event) => event.preventDefault()}>
    <label className="sr-only" htmlFor={`reason-${reportId}`}>Moderation reason</label>
    <input id={`reason-${reportId}`} name="reason" maxLength={1000} placeholder="Reason (required when rejecting)" />
    <button className="button-small" type="button" disabled={pending} onClick={(event) => void decide("approved", event.currentTarget.form!)}>{pending ? <LoaderCircle size={15} className="spin" /> : "Approve"}</button>
    <button className="button-small button-danger" type="button" disabled={pending} onClick={(event) => void decide("rejected", event.currentTarget.form!)}>Reject</button>
    {error && <span className="form-error"><CircleAlert size={14} />{error}</span>}
  </form>;
}
