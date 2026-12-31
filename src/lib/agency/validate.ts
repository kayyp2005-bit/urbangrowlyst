// ============================================================
// Pure input validation for the agency API routes.
// Kept free of server imports so the rules can be unit-tested
// directly and mirrored by the console forms.
// ============================================================

import {
  BILLING_METHODS,
  BILLING_STATUSES,
  parsePeriodEnd,
  type BillingMethod,
  type BillingStatus,
} from './billing';
import type {
  AgencyBillingPatch,
  AgencyCreateClientInput,
  AgencyPaymentInput,
} from './types';

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

const MAX_MONEY = 9_999_999_999.99;

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function readOptionalString(
  value: unknown,
  maxLength: number,
  field: string,
): ValidationResult<string | null> {
  if (value === null || value === undefined) return { ok: true, value: null };
  if (typeof value !== 'string') {
    return { ok: false, error: `${field} must be a string` };
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${field} must be at most ${maxLength} characters` };
  }
  return { ok: true, value: trimmed === '' ? null : trimmed };
}

/**
 * Validate a PATCH body for `account_billing`. Only fields present in
 * the body are returned in the patch; an empty patch is rejected.
 */
export function validateBillingPatch(
  body: unknown,
): ValidationResult<AgencyBillingPatch> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object' };
  }
  const raw = body as Record<string, unknown>;
  const patch: AgencyBillingPatch = {};

  if ('plan' in raw) {
    const res = readOptionalString(raw.plan, 80, 'plan');
    if (!res.ok) return res;
    patch.plan = res.value;
  }

  if ('monthlyFee' in raw) {
    const n = readNumber(raw.monthlyFee);
    if (n === null || n < 0 || n > MAX_MONEY) {
      return { ok: false, error: 'monthlyFee must be a number between 0 and 9999999999.99' };
    }
    patch.monthlyFee = roundMoney(n);
  }

  if ('currency' in raw) {
    if (typeof raw.currency !== 'string' || !/^[A-Za-z]{3}$/.test(raw.currency.trim())) {
      return { ok: false, error: 'currency must be a 3-letter code (e.g. INR)' };
    }
    patch.currency = raw.currency.trim().toUpperCase();
  }

  if ('status' in raw) {
    if (
      typeof raw.status !== 'string' ||
      !(BILLING_STATUSES as readonly string[]).includes(raw.status)
    ) {
      return {
        ok: false,
        error: `status must be one of: ${BILLING_STATUSES.join(', ')}`,
      };
    }
    patch.status = raw.status as BillingStatus;
  }

  if ('periodEnd' in raw) {
    if (raw.periodEnd === null || raw.periodEnd === '') {
      patch.periodEnd = null;
    } else if (typeof raw.periodEnd === 'string') {
      const parsed = parsePeriodEnd(raw.periodEnd);
      if (!parsed) {
        return { ok: false, error: 'periodEnd must be a valid date (YYYY-MM-DD or ISO timestamp)' };
      }
      patch.periodEnd = parsed.toISOString();
    } else {
      return { ok: false, error: 'periodEnd must be a valid date (YYYY-MM-DD or ISO timestamp)' };
    }
  }

  if ('graceDays' in raw) {
    const n = readNumber(raw.graceDays);
    if (n === null || !Number.isInteger(n) || n < 0 || n > 60) {
      return { ok: false, error: 'graceDays must be an integer between 0 and 60' };
    }
    patch.graceDays = n;
  }

  if ('notes' in raw) {
    const res = readOptionalString(raw.notes, 2000, 'notes');
    if (!res.ok) return res;
    patch.notes = res.value;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No billing fields to update' };
  }
  return { ok: true, value: patch };
}

export interface NormalizedPaymentInput {
  amount: number;
  method: BillingMethod;
  reference: string | null;
  notes: string | null;
  paidAt: Date | null;
  periodStart: Date | null;
  periodEnd: Date | null;
  months: number;
}

/** Validate a POST payment body. */
export function validatePaymentInput(
  body: unknown,
): ValidationResult<NormalizedPaymentInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object' };
  }
  const raw = body as Record<string, unknown>;

  const amount = readNumber(raw.amount);
  if (amount === null || amount <= 0 || amount > MAX_MONEY) {
    return { ok: false, error: 'amount must be a number greater than 0' };
  }

  if (
    typeof raw.method !== 'string' ||
    !(BILLING_METHODS as readonly string[]).includes(raw.method)
  ) {
    return {
      ok: false,
      error: `method must be one of: ${BILLING_METHODS.join(', ')}`,
    };
  }

  const referenceRes = readOptionalString(raw.reference, 140, 'reference');
  if (!referenceRes.ok) return referenceRes;
  const notesRes = readOptionalString(raw.notes, 1000, 'notes');
  if (!notesRes.ok) return notesRes;

  let paidAt: Date | null = null;
  if (raw.paidAt !== undefined && raw.paidAt !== null && raw.paidAt !== '') {
    if (typeof raw.paidAt !== 'string') {
      return { ok: false, error: 'paidAt must be a valid date' };
    }
    paidAt = parsePeriodEnd(raw.paidAt);
    if (!paidAt) return { ok: false, error: 'paidAt must be a valid date' };
  }

  let periodStart: Date | null = null;
  if (raw.periodStart !== undefined && raw.periodStart !== null && raw.periodStart !== '') {
    if (typeof raw.periodStart !== 'string') {
      return { ok: false, error: 'periodStart must be a valid date' };
    }
    periodStart = parsePeriodEnd(raw.periodStart);
    if (!periodStart) return { ok: false, error: 'periodStart must be a valid date' };
  }

  let periodEnd: Date | null = null;
  if (raw.periodEnd !== undefined && raw.periodEnd !== null && raw.periodEnd !== '') {
    if (typeof raw.periodEnd !== 'string') {
      return { ok: false, error: 'periodEnd must be a valid date' };
    }
    periodEnd = parsePeriodEnd(raw.periodEnd);
    if (!periodEnd) {
      return { ok: false, error: 'periodEnd must be a valid date (YYYY-MM-DD or ISO timestamp)' };
    }
  }

  let months = 1;
  if (raw.months !== undefined && raw.months !== null && raw.months !== '') {
    const n = readNumber(raw.months);
    if (n === null || !Number.isInteger(n) || n < 1 || n > 36) {
      return { ok: false, error: 'months must be an integer between 1 and 36' };
    }
    months = n;
  }

  return {
    ok: true,
    value: {
      amount: roundMoney(amount),
      method: raw.method as BillingMethod,
      reference: referenceRes.value,
      notes: notesRes.value,
      paidAt,
      periodStart,
      periodEnd,
      months,
    },
  };
}

/** Accepts either a full payment body or `{ input: ... }`-free shape. */
export type { AgencyPaymentInput };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readRequiredName(
  value: unknown,
  field: string,
  maxLength: number,
): ValidationResult<string> {
  if (typeof value !== 'string') {
    return { ok: false, error: `${field} is required` };
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return { ok: false, error: `${field} is required` };
  }
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${field} must be at most ${maxLength} characters` };
  }
  return { ok: true, value: trimmed };
}

/**
 * Validate a POST body for creating a client workspace + owner login.
 * Names are trimmed and the email is lowercased before use.
 */
export function validateCreateClientInput(
  body: unknown,
): ValidationResult<AgencyCreateClientInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object' };
  }
  const raw = body as Record<string, unknown>;

  const workspaceRes = readRequiredName(raw.workspaceName, 'workspaceName', 80);
  if (!workspaceRes.ok) return workspaceRes;

  const ownerRes = readRequiredName(raw.ownerName, 'ownerName', 80);
  if (!ownerRes.ok) return ownerRes;

  if (typeof raw.ownerEmail !== 'string' || raw.ownerEmail.trim() === '') {
    return { ok: false, error: 'ownerEmail is required' };
  }
  const email = raw.ownerEmail.trim().toLowerCase();
  if (email.length > 254) {
    return { ok: false, error: 'ownerEmail must be at most 254 characters' };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'ownerEmail must be a valid email address' };
  }

  return {
    ok: true,
    value: {
      workspaceName: workspaceRes.value,
      ownerName: ownerRes.value,
      ownerEmail: email,
    },
  };
}
