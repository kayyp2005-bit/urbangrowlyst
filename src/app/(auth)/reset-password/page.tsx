"use client";

// ============================================================
// /reset-password — the form the password-reset email leads to.
//
// The emailed link lands on /auth/callback, which forwards to this
// page. On arrival the visitor either has a recovery session (show the
// form) or doesn't (the link was spent or expired — say so, with a way
// to request a new one). Links requested by /forgot-password deliver
// the session in the URL fragment (implicit flow, works in any
// browser); PKCE / token-hash links arrive with the session in cookies
// written by /auth/callback. Bouncing to /login with no explanation was
// the locked-out experience issue #592 describes.
//
// Not gated by the middleware on purpose: the "expired" state must be
// reachable signed-out, and a signed-in visitor must not be redirected
// away from the very page they need.
// ============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { parseRecoveryFragment } from "@/lib/auth/recovery";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { CheckCircle, KeyRound, Loader2, MailX } from "lucide-react";

type Status = "checking" | "ready" | "expired" | "done";

const FIELD_LABEL =
  "font-mono text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase";

// Recovery adoption starts once per page load, even though React
// StrictMode runs mount effects twice in development. The first run
// parses and scrubs the hash synchronously, so without this cache the
// second run would see no fragment and ask getUser() while setSession()
// is still in flight — and wrongly report a valid link as expired.
let recoveryAdoption: Promise<Status> | null = null;

function adoptRecoveryFragment(supabase: SupabaseClient): Promise<Status> | null {
  if (recoveryAdoption) return recoveryAdoption;

  // Recovery links requested by /forgot-password arrive with the
  // session in the URL fragment (implicit flow), so the link works in
  // whatever browser or device opened the email. The shared SSR client
  // is PKCE-only and ignores fragments, so adopt the tokens here.
  const recovery = parseRecoveryFragment(window.location.hash);
  if (!recovery) return null;

  // Scrub the tokens from the address bar and history before any await.
  window.history.replaceState(
    window.history.state,
    "",
    window.location.pathname + window.location.search,
  );

  recoveryAdoption =
    recovery.kind === "error"
      ? Promise.resolve<Status>("expired")
      : supabase.auth
          .setSession({
            access_token: recovery.accessToken,
            refresh_token: recovery.refreshToken,
          })
          .then(({ error }) => (error ? "expired" : "ready"));

  return recoveryAdoption;
}

export default function ResetPasswordPage() {
  const t = useTranslations("ResetPasswordPage");
  const supabase = createClient();

  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const settle = (next: Status) => {
      if (!cancelled) setStatus(next);
    };

    async function resolveSession() {
      const adoption = adoptRecoveryFragment(supabase);
      if (adoption) {
        settle(await adoption);
        return;
      }

      // PKCE / token-hash links were exchanged server-side by
      // /auth/callback, which wrote the session cookies.
      const {
        data: { user },
      } = await supabase.auth.getUser();
      settle(user ? "ready" : "expired");
    }

    resolveSession();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(t("passwordsMismatch"));
      return;
    }
    // Same floor as /signup.
    if (password.length < 6) {
      setError(t("passwordTooShort"));
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }
    setStatus("done");
  };

  if (status === "checking") {
    return (
      <AuthShell
        title={t("title")}
        description={t("desc")}
        icon={<KeyRound />}
      >
        <div className="flex items-center gap-2.5 rounded-lg border-2 border-dashed border-foreground/25 px-3.5 py-3 font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("checking")}
        </div>
      </AuthShell>
    );
  }

  if (status === "expired") {
    return (
      <AuthShell
        title={t("expiredTitle")}
        description={t("expiredDesc")}
        icon={<MailX />}
      >
        <div className="flex flex-col gap-3">
          <Link href="/forgot-password">
            <Button className="h-11 w-full text-base">
              {t("requestNewLink")}
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" className="h-11 w-full">
              {t("backToSignIn")}
            </Button>
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (status === "done") {
    return (
      <AuthShell
        title={t("successTitle")}
        description={t("successDesc")}
        icon={<CheckCircle />}
      >
        <Button
          className="h-11 w-full text-base"
          onClick={() => {
            // Full-page navigation, like /login: the middleware
            // gating /dashboard must see the session cookies on a
            // fresh top-level request, which a soft router.push
            // can race (issue #365).
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- deliberate full reload so the auth cookies reach the middleware
            window.location.href = "/dashboard";
          }}
        >
          {t("continueToDashboard")}
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("title")} description={t("desc")} icon={<KeyRound />}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border-2 border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="password" className={FIELD_LABEL}>
            {t("passwordLabel")}
          </Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="h-10 bg-background"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmPassword" className={FIELD_LABEL}>
            {t("confirmPasswordLabel")}
          </Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder={t("confirmPasswordPlaceholder")}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="h-10 bg-background"
          />
        </div>

        <Button type="submit" disabled={saving} className="mt-2 h-11 w-full text-base">
          {saving ? t("saving") : t("submit")}
        </Button>
      </form>
    </AuthShell>
  );
}
