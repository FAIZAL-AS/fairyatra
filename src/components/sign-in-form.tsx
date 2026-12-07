"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { CircleAlert, LoaderCircle, Mail } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";

export function SignInForm({ language, nextPath }: { language: Language; nextPath: string }) {
  const t = getMessages(language); const [pending, setPending] = useState(false); const [sent, setSent] = useState(false); const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !key) throw new Error(t.missingConfig);
      const form = new FormData(event.currentTarget); const email = String(form.get("email") ?? "").trim();
      const supabase = createBrowserClient(url, key);
      const callback = new URL("/auth/callback", window.location.origin); callback.searchParams.set("next", `${nextPath}?lang=${language}`);
      const { error: authError } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: callback.toString() } });
      if (authError) throw new Error(authError.message);
      setSent(true);
    } catch (caught) { setError(caught instanceof Error ? caught.message : t.errorTitle); }
    finally { setPending(false); }
  }
  return <div className="form-panel"><form className="signin-form" onSubmit={submit}>
    <label>{t.email}<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
    <button className="button button-primary" type="submit" disabled={pending}>{pending ? <LoaderCircle size={17} className="spin" /> : <Mail size={17} />}{t.sendCode}</button>
  </form>
  {sent && <p className="auth-status" role="status">{t.sentLink}</p>}
  {error && <p className="form-error" role="alert"><CircleAlert size={16} />{error}</p>}
  </div>;
}
