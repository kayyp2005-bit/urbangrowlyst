// ============================================================
// Recovery-link helpers for /reset-password.
//
// /forgot-password asks Supabase for a recovery email without a PKCE
// challenge (implicit flow) so the emailed link works in whatever
// browser or device opens it — the phone's mail app, not just the
// browser that requested it. Supabase then redirects to the app with
// the recovery session in the URL *fragment*:
//
//   /reset-password#access_token=…&refresh_token=…&type=recovery
//   /reset-password#error=access_denied&error_code=otp_expired&…
//
// Fragments never reach the server, and the shared @supabase/ssr
// browser client is PKCE-only (it rejects implicit URLs), so
// /reset-password parses the fragment itself and hands the tokens to
// `supabase.auth.setSession`. Pure function, kept out of the page so
// it can be unit tested without jsdom.
// ============================================================

export type RecoveryFragment =
  | { kind: 'session'; accessToken: string; refreshToken: string }
  /** Supabase rejected the link (expired, already used, …). */
  | { kind: 'error' };

/**
 * Parse `window.location.hash` for an implicit-flow recovery result.
 * Returns `null` when the hash carries neither an error nor a pair of
 * session tokens (e.g. a PKCE arrival where the callback already wrote
 * the cookies, or an unrelated anchor).
 */
export function parseRecoveryFragment(hash: string): RecoveryFragment | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) return null;

  const params = new URLSearchParams(raw);
  if (
    params.get('error') ||
    params.get('error_code') ||
    params.get('error_description')
  ) {
    return { kind: 'error' };
  }

  const accessToken = params.get('access_token')?.trim();
  const refreshToken = params.get('refresh_token')?.trim();
  if (!accessToken || !refreshToken) return null;

  // Guard against adopting some other flow's implicit tokens.
  const type = params.get('type');
  if (type && type !== 'recovery') return null;

  return { kind: 'session', accessToken, refreshToken };
}
