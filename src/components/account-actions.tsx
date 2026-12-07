"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, LogOut, Trash2 } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";

export function AccountActions({ language }: { language: Language }) {
  const t = getMessages(language); const [confirmation, setConfirmation] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function removeAccount() {
    if (confirmation !== "DELETE") return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/account/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? t.errorTitle);
      router.push("/?accountDeleted=1"); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : t.errorTitle); setBusy(false); }
  }
  return <section className="account-tools">
    <form action="/auth/sign-out" method="post"><button className="button-small" type="submit"><LogOut size={14} />{t.signOut}</button></form>
    <div className="account-delete"><div><h3>{t.deleteAccountTitle}</h3><p>{t.deleteAccountDescription}</p></div>
      <div className="account-delete-controls"><label className="sr-only" htmlFor="delete-confirmation">{t.deleteAccountConfirm}</label><input id="delete-confirmation" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="DELETE" autoComplete="off" /><button className="button-small button-danger" type="button" disabled={busy || confirmation !== "DELETE"} onClick={() => void removeAccount()}><Trash2 size={14} />{t.deleteAccountButton}</button></div>
      {error && <p className="form-error"><CircleAlert size={14} />{error}</p>}
    </div>
  </section>;
}
