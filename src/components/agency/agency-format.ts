// Client-side formatting helpers for the Agency Console.
//
// Billing dates are stored as UTC end-of-day instants (a bare
// YYYY-MM-DD becomes 23:59:59.999Z), so calendar dates are always
// formatted in UTC — that keeps the date shown identical to what the
// agency typed, regardless of the browser's timezone.

export function formatBillingDate(
  iso: string | null | undefined,
  locale = 'en-IN',
): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** ISO instant → `YYYY-MM-DD` for a native `<input type="date">`. */
export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

/** Today's local calendar date as `YYYY-MM-DD`. */
export function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const BILLING_STATUS_BADGE: Record<string, string> = {
  active:
    'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  trial: 'border-primary/40 bg-primary/10 text-primary-text',
  overdue:
    'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  suspended: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
};
