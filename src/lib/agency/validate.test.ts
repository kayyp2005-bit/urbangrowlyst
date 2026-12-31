import { describe, expect, it } from 'vitest';

import {
  isUuid,
  validateBillingPatch,
  validateCreateClientInput,
  validatePaymentInput,
} from './validate';

type AnyResult = { ok: true; value: unknown } | { ok: false; error: string };

function expectError(result: AnyResult) {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(typeof result.error).toBe('string');
}

describe('isUuid', () => {
  it('accepts canonical UUIDs (any case) and rejects everything else', () => {
    expect(isUuid('b1a9e636-660d-4119-9bd2-bf7a729d7431')).toBe(true);
    expect(isUuid('B1A9E636-660D-4119-9BD2-BF7A729D7431')).toBe(true);
    expect(isUuid('not-a-uuid')).toBe(false);
    expect(isUuid('')).toBe(false);
    expect(isUuid(null)).toBe(false);
    expect(isUuid(123)).toBe(false);
    expect(isUuid('b1a9e636660d41199bd2bf7a729d7431')).toBe(false);
  });
});

describe('validateBillingPatch', () => {
  it('rejects non-objects and empty patches', () => {
    expectError(validateBillingPatch(null));
    expectError(validateBillingPatch('x'));
    expectError(validateBillingPatch([1, 2]));
    expectError(validateBillingPatch({}));
    expectError(validateBillingPatch({ unknownField: true }));
  });

  it('returns only the fields that were present', () => {
    const res = validateBillingPatch({ plan: 'Growth', monthlyFee: 4999 });
    expect(res).toEqual({ ok: true, value: { plan: 'Growth', monthlyFee: 4999 } });
  });

  it('trims strings, converts blanks to null, and enforces length limits', () => {
    const res = validateBillingPatch({
      plan: '  Growth  ',
      notes: '   ',
    });
    expect(res).toEqual({ ok: true, value: { plan: 'Growth', notes: null } });

    expect(validateBillingPatch({ plan: null })).toEqual({
      ok: true,
      value: { plan: null },
    });
    expectError(validateBillingPatch({ plan: 'x'.repeat(81) }));
    expectError(validateBillingPatch({ notes: 'x'.repeat(2001) }));
    expectError(validateBillingPatch({ notes: 123 }));
    expectError(validateBillingPatch({ plan: 42 }));
  });

  it('validates monthlyFee as a non-negative number and rounds to 2dp', () => {
    expect(validateBillingPatch({ monthlyFee: '4999.456' })).toEqual({
      ok: true,
      value: { monthlyFee: 4999.46 },
    });
    expect(validateBillingPatch({ monthlyFee: 0 })).toEqual({
      ok: true,
      value: { monthlyFee: 0 },
    });
    expectError(validateBillingPatch({ monthlyFee: -1 }));
    expectError(validateBillingPatch({ monthlyFee: 'abc' }));
    expectError(validateBillingPatch({ monthlyFee: '' }));
    expectError(validateBillingPatch({ monthlyFee: Number.POSITIVE_INFINITY }));
    expectError(validateBillingPatch({ monthlyFee: 10_000_000_000 }));
    expectError(validateBillingPatch({ monthlyFee: null }));
  });

  it('requires a 3-letter currency and upper-cases it', () => {
    expect(validateBillingPatch({ currency: 'inr' })).toEqual({
      ok: true,
      value: { currency: 'INR' },
    });
    expectError(validateBillingPatch({ currency: 'rupees' }));
    expectError(validateBillingPatch({ currency: 'IN' }));
    expectError(validateBillingPatch({ currency: 356 }));
    expectError(validateBillingPatch({ currency: null }));
  });

  it('only accepts known stored statuses', () => {
    for (const status of ['trial', 'active', 'suspended']) {
      expect(validateBillingPatch({ status })).toEqual({
        ok: true,
        value: { status },
      });
    }
    expectError(validateBillingPatch({ status: 'overdue' }));
    expectError(validateBillingPatch({ status: 'cancelled' }));
    expectError(validateBillingPatch({ status: null }));
  });

  it('normalises periodEnd: null/blank clears, bare dates become end-of-day UTC', () => {
    expect(validateBillingPatch({ periodEnd: null })).toEqual({
      ok: true,
      value: { periodEnd: null },
    });
    expect(validateBillingPatch({ periodEnd: '' })).toEqual({
      ok: true,
      value: { periodEnd: null },
    });
    expect(validateBillingPatch({ periodEnd: '2026-07-31' })).toEqual({
      ok: true,
      value: { periodEnd: '2026-07-31T23:59:59.999Z' },
    });
    expect(validateBillingPatch({ periodEnd: '2026-07-31T10:00:00.000Z' })).toEqual({
      ok: true,
      value: { periodEnd: '2026-07-31T10:00:00.000Z' },
    });
    expectError(validateBillingPatch({ periodEnd: 'soon' }));
    expectError(validateBillingPatch({ periodEnd: 12345 }));
  });

  it('validates graceDays as an integer between 0 and 60', () => {
    expect(validateBillingPatch({ graceDays: 0 })).toEqual({
      ok: true,
      value: { graceDays: 0 },
    });
    expect(validateBillingPatch({ graceDays: '7' })).toEqual({
      ok: true,
      value: { graceDays: 7 },
    });
    expect(validateBillingPatch({ graceDays: 60 })).toEqual({
      ok: true,
      value: { graceDays: 60 },
    });
    expectError(validateBillingPatch({ graceDays: -1 }));
    expectError(validateBillingPatch({ graceDays: 61 }));
    expectError(validateBillingPatch({ graceDays: 1.5 }));
    expectError(validateBillingPatch({ graceDays: 'abc' }));
    expectError(validateBillingPatch({ graceDays: null }));
  });
});

describe('validatePaymentInput', () => {
  const valid = { amount: 4999, method: 'upi' };

  it('rejects non-objects', () => {
    expectError(validatePaymentInput(null));
    expectError(validatePaymentInput([]));
    expectError(validatePaymentInput('x'));
  });

  it('accepts the minimal payload with sensible defaults', () => {
    const res = validatePaymentInput(valid);
    expect(res).toEqual({
      ok: true,
      value: {
        amount: 4999,
        method: 'upi',
        reference: null,
        notes: null,
        paidAt: null,
        periodStart: null,
        periodEnd: null,
        months: 1,
      },
    });
  });

  it('accepts numeric strings for amount and rounds to 2dp', () => {
    const res = validatePaymentInput({ ...valid, amount: '1999.999' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.amount).toBe(2000);
  });

  it('rejects non-positive, missing or non-numeric amounts', () => {
    expectError(validatePaymentInput({ method: 'upi' }));
    expectError(validatePaymentInput({ ...valid, amount: 0 }));
    expectError(validatePaymentInput({ ...valid, amount: -10 }));
    expectError(validatePaymentInput({ ...valid, amount: 'abc' }));
    expectError(validatePaymentInput({ ...valid, amount: null }));
    expectError(validatePaymentInput({ ...valid, amount: 10_000_000_000 }));
  });

  it('requires a known payment method', () => {
    for (const method of ['upi', 'bank_transfer', 'cash', 'card', 'razorpay', 'other']) {
      expect(validatePaymentInput({ ...valid, method }).ok).toBe(true);
    }
    expectError(validatePaymentInput({ ...valid, method: 'bitcoin' }));
    expectError(validatePaymentInput({ ...valid, method: null }));
  });

  it('trims optional strings and enforces length limits', () => {
    const res = validatePaymentInput({
      ...valid,
      reference: '  UPI-123  ',
      notes: '  first installment ',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.reference).toBe('UPI-123');
      expect(res.value.notes).toBe('first installment');
    }
    expectError(validatePaymentInput({ ...valid, reference: 'x'.repeat(141) }));
    expectError(validatePaymentInput({ ...valid, notes: 'x'.repeat(1001) }));
    expectError(validatePaymentInput({ ...valid, reference: 5 }));
  });

  it('parses paidAt / periodStart / periodEnd dates', () => {
    const res = validatePaymentInput({
      ...valid,
      paidAt: '2026-06-01',
      periodStart: '2026-06-01',
      periodEnd: '2026-07-01',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.paidAt?.toISOString()).toBe('2026-06-01T23:59:59.999Z');
      expect(res.value.periodStart?.toISOString()).toBe('2026-06-01T23:59:59.999Z');
      expect(res.value.periodEnd?.toISOString()).toBe('2026-07-01T23:59:59.999Z');
    }
    expectError(validatePaymentInput({ ...valid, paidAt: 'nope' }));
    expectError(validatePaymentInput({ ...valid, periodStart: 'nope' }));
    expectError(validatePaymentInput({ ...valid, periodEnd: 'nope' }));
    expectError(validatePaymentInput({ ...valid, periodEnd: 20260701 }));
  });

  it('validates months as an integer between 1 and 36 with default 1', () => {
    const res = validatePaymentInput({ ...valid, months: '3' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.months).toBe(3);
    expectError(validatePaymentInput({ ...valid, months: 0 }));
    expectError(validatePaymentInput({ ...valid, months: 37 }));
    expectError(validatePaymentInput({ ...valid, months: 1.5 }));
    expectError(validatePaymentInput({ ...valid, months: 'x' }));
  });
});

describe('validateCreateClientInput', () => {
  const valid = {
    workspaceName: 'Sugar & Crumb Cake Studio',
    ownerName: 'Meera Kapoor',
    ownerEmail: 'owner@example.com',
  };

  it('trims names and lowercases the owner email', () => {
    const res = validateCreateClientInput({
      workspaceName: '  Sugar & Crumb  ',
      ownerName: ' Meera Kapoor ',
      ownerEmail: ' Owner@Example.COM ',
    });
    expect(res).toEqual({
      ok: true,
      value: {
        workspaceName: 'Sugar & Crumb',
        ownerName: 'Meera Kapoor',
        ownerEmail: 'owner@example.com',
      },
    });
  });

  it('rejects non-object bodies', () => {
    expectError(validateCreateClientInput(null));
    expectError(validateCreateClientInput('x'));
    expectError(validateCreateClientInput([valid]));
  });

  it('requires workspace name and owner name up to 80 characters', () => {
    expectError(validateCreateClientInput({ ...valid, workspaceName: '   ' }));
    expectError(validateCreateClientInput({ ...valid, workspaceName: 42 }));
    expectError(validateCreateClientInput({ ...valid, workspaceName: 'x'.repeat(81) }));
    expectError(validateCreateClientInput({ ...valid, ownerName: '' }));
    expectError(validateCreateClientInput({ ...valid, ownerName: 'x'.repeat(81) }));
  });

  it('requires a valid owner email up to 254 characters', () => {
    expectError(validateCreateClientInput({ ...valid, ownerEmail: '' }));
    expectError(validateCreateClientInput({ ...valid, ownerEmail: 'not-an-email' }));
    expectError(
      validateCreateClientInput({ ...valid, ownerEmail: `${'a'.repeat(250)}@x.co` }),
    );
  });

  it('returns the exact server messages', () => {
    const long = 'x'.repeat(81);
    const longEmail = `${'a'.repeat(250)}@x.co`;
    expect(validateCreateClientInput({ ...valid, workspaceName: ' ' })).toEqual({
      ok: false,
      error: 'workspaceName is required',
    });
    expect(validateCreateClientInput({ ...valid, workspaceName: long })).toEqual({
      ok: false,
      error: 'workspaceName must be at most 80 characters',
    });
    expect(validateCreateClientInput({ ...valid, ownerName: ' ' })).toEqual({
      ok: false,
      error: 'ownerName is required',
    });
    expect(validateCreateClientInput({ ...valid, ownerName: long })).toEqual({
      ok: false,
      error: 'ownerName must be at most 80 characters',
    });
    expect(validateCreateClientInput({ ...valid, ownerEmail: ' ' })).toEqual({
      ok: false,
      error: 'ownerEmail is required',
    });
    expect(validateCreateClientInput({ ...valid, ownerEmail: 'nope' })).toEqual({
      ok: false,
      error: 'ownerEmail must be a valid email address',
    });
    expect(validateCreateClientInput({ ...valid, ownerEmail: longEmail })).toEqual({
      ok: false,
      error: 'ownerEmail must be at most 254 characters',
    });
  });
});
