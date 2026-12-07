"use client";

import { useState } from "react";
import { CircleAlert, FileUp, LoaderCircle } from "lucide-react";

export function CsvImportForm() {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/official-prices", { method: "POST", body: new FormData(form) });
      const payload = await response.json() as { error?: string; imported?: number; duplicates?: number };
      if (!response.ok) throw new Error(payload.error ?? "Import failed.");
      setMessage(`${payload.imported} rows imported; ${payload.duplicates} duplicate rows skipped.`); form.reset();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Import failed."); }
    finally { setBusy(false); }
  }
  return <div className="form-panel csv-import-panel"><p>Upload official fares only when you have an authorised source. Imports stay separate from community reports.</p><a className="text-link" href="/official-prices-template.csv" download>Download header template</a>
    <form className="csv-import-form" onSubmit={submit}><label>Official fare CSV<input type="file" name="csv" accept=".csv,text/csv" required /></label><button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <FileUp size={16} />}Import CSV</button></form>
    {message && <p className="auth-status" role="status">{message}</p>}{error && <p className="form-error" role="alert"><CircleAlert size={15} />{error}</p>}
  </div>;
}
