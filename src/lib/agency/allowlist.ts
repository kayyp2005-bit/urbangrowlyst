// ============================================================
// Agency admin allowlist.
//
// The agency (platform operator) console is gated by email, not by
// a workspace role: client workspace owners are admins *inside*
// their own workspace and must never reach `/agency`. The list is
// read from `AGENCY_ADMIN_EMAILS` (comma-separated, case-
// insensitive). It fails closed when the variable is unset or
// blank — there is deliberately no built-in fallback address that
// a visitor could register.
// ============================================================

/** Parse the comma-separated env var into a normalised list. */
export function parseAgencyAdminEmails(
  raw: string | null | undefined,
): string[] {
  const fromEnv = (raw ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set(fromEnv));
}

/** True when `email` is on the agency admin allowlist. */
export function isAgencyAdminEmail(
  email: string | null | undefined,
  raw: string | null | undefined = process.env.AGENCY_ADMIN_EMAILS,
): boolean {
  if (!email) return false;
  return parseAgencyAdminEmails(raw).includes(email.trim().toLowerCase());
}
