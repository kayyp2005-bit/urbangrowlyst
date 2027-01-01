// ============================================================
// Agency billing state — pure logic + DB helpers.
//
// `account_billing` stores the *stored* status (trial / active /
// suspended) and the paid-until instant. The status the app acts on
// is derived on every read so enforcement never depends on a cron
// sweep having run:
//
//   • stored `suspended`                → blocked (manual or swept)
//   • `period_end` in the future        → trial / active
//   • past `period_end`, inside grace   → overdue (not blocked)
//   • past `period_end + grace_days`    → blocked (auto-overdue)
//   • no billing row / NULL period_end  → active, never blocked
//
// Everything here is pure except `getAccountBillingState` and
// `sweepOverdueAccounts`, which take a Supabase client. Both fail
// open: a missing row or a failed lookup must never lock a client
// out of their workspace.
// ============================================================

import type { SupabaseClient } from '@supabase/supabase-js';

export const BILLING_STATUSES = ['trial', 'active', 'suspended'] as const;
export type BillingStatus = (typeof BILLING_STATUSES)[number];

export const EFFECTIVE_BILLING_STATUSES = [
  'trial',
  'active',
  'overdue',
  'suspended',
] as const;
export type EffectiveBillingStatus = (typeof EFFECTIVE_BILLING_STATUSES)[number];

export const BILLING_METHODS = [
  'upi',
  'bank_transfer',
  'cash',
  'card',
  'razorpay',
  'other',
] as const;
export type BillingMethod = (typeof BILLING_METHODS)[number];

export const SUSPENSION_REASONS = ['manual', 'auto_overdue'] as const;
export type SuspensionReason = (typeof SUSPENSION_REASONS)[number];

export const DEFAULT_GRACE_DAYS = 3;

/** Raw `account_billing` row shape (snake_case, as PostgREST returns it). */
export interface BillingRow {
  account_id: string;
  plan?: string | null;
  monthly_fee?: number | string | null;
  currency?: string | null;
  status?: string | null;
  period_end?: string | null;
  grace_days?: number | string | null;
  notes?: string | null;
  suspended_at?: string | null;
  suspended_reason?: string | null;
}

/** Derived state every caller (banner, API, send gates) consumes. */
export interface BillingState {
  /** Effective status the app acts on. */
  status: EffectiveBillingStatus;
  /** Status as stored in `account_billing`. */
  storedStatus: BillingStatus;
  /** True when outbound sends / campaigns / AI must be refused. */
  blocked: boolean;
  /** Past `period_end` but still inside the grace window. */
  inGrace: boolean;
  /** Past `period_end` (regardless of grace). */
  isOverdue: boolean;
  periodEnd: Date | null;
  graceEndsAt: Date | null;
  graceDays: number;
  /** Whole days past `period_end`; 0 when not overdue. */
  daysOverdue: number;
  /** Days until `period_end` (negative when overdue); null when unbilled. */
  daysUntilDue: number | null;
  plan: string | null;
  monthlyFee: number;
  currency: string;
  notes: string | null;
  suspendedAt: Date | null;
  suspendedReason: SuspensionReason | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function toFiniteNumber(value: unknown, fallback = 0): number {
  // null / undefined / '' mean "not set" — use the fallback rather than
  // letting Number(null) === 0 or Number('') === 0 win.
  if (value === null || value === undefined || value === '') return fallback;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normaliseStoredStatus(value: unknown): BillingStatus {
  return (BILLING_STATUSES as readonly string[]).includes(value as string)
    ? (value as BillingStatus)
    : 'active';
}

function normaliseReason(value: unknown): SuspensionReason | null {
  return (SUSPENSION_REASONS as readonly string[]).includes(value as string)
    ? (value as SuspensionReason)
    : null;
}

function normaliseGraceDays(value: unknown): number {
  const n = Math.trunc(toFiniteNumber(value, DEFAULT_GRACE_DAYS));
  return Math.min(60, Math.max(0, n));
}

/**
 * Add calendar months, clamping the day to the target month's length
 * (Jan 31 + 1 month = Feb 28/29). Operates in UTC — billing dates are
 * stored as instants and rendered in the viewer's locale.
 */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const daysInTargetMonth = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, daysInTargetMonth));
  return result;
}

/**
 * Parse a period-end value coming from the UI or API. A bare
 * `YYYY-MM-DD` means "paid through the end of that day" (23:59:59.999
 * UTC); a full ISO timestamp is honoured as-is.
 */
export function parsePeriodEnd(value: string | null | undefined): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}T23:59:59.999Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return parseDate(trimmed);
}

/**
 * Derive the effective billing state for a row (or null when the
 * workspace has no billing record yet).
 */
export function evaluateBilling(
  row: BillingRow | null | undefined,
  now: Date = new Date(),
): BillingState {
  const storedStatus = normaliseStoredStatus(row?.status);
  const periodEnd = parseDate(row?.period_end);
  const graceDays = normaliseGraceDays(row?.grace_days);
  const graceEndsAt = periodEnd
    ? new Date(periodEnd.getTime() + graceDays * DAY_MS)
    : null;

  const storedSuspended = storedStatus === 'suspended';
  const isOverdue = Boolean(periodEnd && now.getTime() > periodEnd.getTime());
  const pastGrace = Boolean(
    graceEndsAt && now.getTime() > graceEndsAt.getTime(),
  );
  const blocked = storedSuspended || pastGrace;
  const inGrace = isOverdue && !pastGrace && !storedSuspended;

  const status: EffectiveBillingStatus = blocked
    ? 'suspended'
    : isOverdue
      ? 'overdue'
      : storedStatus;

  const daysOverdue = isOverdue
    ? Math.max(
        1,
        Math.floor((now.getTime() - periodEnd!.getTime()) / DAY_MS),
      )
    : 0;
  // `|| 0` normalises -0 (produced by Math.ceil on a tiny negative
  // difference) so callers can compare with Object.is-style equality.
  const daysUntilDue = periodEnd
    ? Math.ceil((periodEnd.getTime() - now.getTime()) / DAY_MS) || 0
    : null;

  return {
    status,
    storedStatus,
    blocked,
    inGrace,
    isOverdue,
    periodEnd,
    graceEndsAt,
    graceDays,
    daysOverdue,
    daysUntilDue,
    plan: row?.plan?.trim() || null,
    monthlyFee: toFiniteNumber(row?.monthly_fee, 0),
    currency: row?.currency?.trim() || 'INR',
    notes: row?.notes?.trim() || null,
    suspendedAt: parseDate(row?.suspended_at),
    suspendedReason: normaliseReason(row?.suspended_reason),
  };
}

/** The state of a workspace with no billing record: active, unbilled. */
export function unbilledState(now: Date = new Date()): BillingState {
  return evaluateBilling(null, now);
}

/**
 * Columns workspace members may read from `account_billing`. Internal
 * agency notes are deliberately excluded and protected by column-level
 * grants (migration 074); agency routes read full rows via the service
 * role instead.
 */
export const MEMBER_BILLING_COLUMNS =
  'account_id, plan, monthly_fee, currency, status, period_end, grace_days, suspended_at, suspended_reason';

/**
 * Load + derive a workspace's billing state. Fail-open: any query
 * error or missing row resolves to the unbilled/active state.
 */
export async function getAccountBillingState(
  db: SupabaseClient,
  accountId: string,
  now: Date = new Date(),
): Promise<BillingState> {
  try {
    const { data, error } = await db
      .from('account_billing')
      .select(MEMBER_BILLING_COLUMNS)
      .eq('account_id', accountId)
      .maybeSingle();
    if (error || !data) return unbilledState(now);
    return evaluateBilling(data as BillingRow, now);
  } catch (err) {
    console.error('[agency] billing lookup failed:', err);
    return unbilledState(now);
  }
}

/** Convenience for send gates — true when outbound work must stop. */
export async function isAccountBlocked(
  db: SupabaseClient,
  accountId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const state = await getAccountBillingState(db, accountId, now);
  return state.blocked;
}

/**
 * Persist `suspended` for every workspace that has run past
 * `period_end + grace_days` while still stored as trial/active.
 *
 * Enforcement never waits for this sweep (reads derive the blocked
 * state themselves); the sweep exists so the agency console and the
 * client banner show a stable stored status, and so a manual
 * reactivation has something explicit to clear.
 *
 * Returns the number of rows transitioned.
 */
export async function sweepOverdueAccounts(
  db: SupabaseClient,
  now: Date = new Date(),
): Promise<number> {
  const { data, error } = await db
    .from('account_billing')
    .select('account_id, status, period_end, grace_days')
    .in('status', ['trial', 'active'])
    .not('period_end', 'is', null);

  if (error || !data) {
    if (error) console.error('[agency] billing sweep lookup failed:', error);
    return 0;
  }

  const due = (data as BillingRow[]).filter(
    (row) => evaluateBilling(row, now).blocked,
  );
  if (due.length === 0) return 0;

  let suspended = 0;
  for (const row of due) {
    const { data: updated, error: updateError } = await db
      .from('account_billing')
      .update({
        status: 'suspended',
        suspended_at: now.toISOString(),
        suspended_reason: 'auto_overdue',
        updated_at: now.toISOString(),
      })
      .eq('account_id', row.account_id)
      .in('status', ['trial', 'active'])
      // If a payment landed after the read, period_end changed and this
      // conditional update matches nothing instead of suspending a paid client.
      .eq('period_end', row.period_end)
      .select('account_id');
    if (updateError) {
      console.error(
        `[agency] failed to suspend account ${row.account_id}:`,
        updateError,
      );
    } else {
      suspended += updated?.length ?? 0;
    }
  }
  return suspended;
}

/** Wire-safe billing state (dates as ISO strings). */
export interface BillingJson {
  status: EffectiveBillingStatus;
  storedStatus: BillingStatus;
  blocked: boolean;
  inGrace: boolean;
  isOverdue: boolean;
  periodEnd: string | null;
  graceEndsAt: string | null;
  graceDays: number;
  daysOverdue: number;
  daysUntilDue: number | null;
  plan: string | null;
  monthlyFee: number;
  currency: string;
  notes: string | null;
  suspendedAt: string | null;
  suspendedReason: SuspensionReason | null;
}

export function serializeBilling(state: BillingState): BillingJson {
  return {
    status: state.status,
    storedStatus: state.storedStatus,
    blocked: state.blocked,
    inGrace: state.inGrace,
    isOverdue: state.isOverdue,
    periodEnd: state.periodEnd ? state.periodEnd.toISOString() : null,
    graceEndsAt: state.graceEndsAt ? state.graceEndsAt.toISOString() : null,
    graceDays: state.graceDays,
    daysOverdue: state.daysOverdue,
    daysUntilDue: state.daysUntilDue,
    plan: state.plan,
    monthlyFee: state.monthlyFee,
    currency: state.currency,
    notes: state.notes,
    suspendedAt: state.suspendedAt ? state.suspendedAt.toISOString() : null,
    suspendedReason: state.suspendedReason,
  };
}

/** Format a money amount for display (INR-friendly by default). */
export function formatMoney(
  amount: number,
  currency = 'INR',
  locale = 'en-IN',
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
