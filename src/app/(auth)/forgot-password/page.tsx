"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { CheckCircle, KeyRound, ArrowLeft } from "lucide-react";

// Password-recovery links have to work in whatever browser or device
// opens the email (requested on a laptop, clicked in the phone's mail
// app). The app's shared @supabase/ssr browser client is PKCE-only: it
// binds the link to a one-time verifier kept in the requesting
// browser's cookies, so a link opened anywhere else fails at
// /auth/callback with "PKCE code verifier not found". Request the
// recovery without a PKCE challenge (implicit flow) instead; Supabase
// then returns the recovery session to /reset-password in the URL
// fragment, which that page adopts no matter where the link was opened.
// A distinct storage key keeps this throwaway client from colliding
// with the session client.
function sendPasswordResetEmail(email: string, redirectTo: string) {
  const recovery = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        flowType: "implicit",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "urbangrowlyst-password-recovery",
      },
    },
  );

  return recovery.auth.resetPasswordForEmail(email, { redirectTo });
}

export default function ForgotPasswordPage() {
  const t = useTranslations("ForgotPasswordPage");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // The emailed link returns to /auth/callback, which hands the
    // recovery session to /reset-password (issue #592). Supabase must
    // allow this origin under Authentication → URL Configuration →
    // Redirect URLs, or it silently falls back to its Site URL; see
    // docs/auth-emails.md.
    const { error } = await sendPasswordResetEmail(
      email,
      `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
    );

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  };

  if (success) {
    return (
      <AuthShell
        title={t("checkEmailTitle")}
        description={t.rich("checkEmailDesc", {
          email,
          strong: (chunks) => (
            <span className="font-bold text-foreground">{chunks}</span>
          ),
        })}
        icon={<CheckCircle />}
      >
        <Link href="/login">
          <Button variant="outline" className="h-11 w-full">
            {t("backToSignIn")}
          </Button>
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("title")}
      description={t("desc")}
      icon={<KeyRound />}
    >
      <form onSubmit={handleReset} className="flex flex-col gap-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border-2 border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label
            htmlFor="email"
            className="font-mono text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
          >
            {t("emailLabel")}
          </Label>
          <Input
            id="email"
            type="email"
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-10 bg-background"
          />
        </div>

        <Button type="submit" disabled={loading} className="mt-2 h-11 w-full text-base">
          {loading ? t("sending") : t("sendLink")}
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-6 flex items-center justify-center gap-2 border-t border-dashed border-foreground/20 pt-5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("backToSignIn")}
      </Link>
    </AuthShell>
  );
}
