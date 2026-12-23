import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import { createFakeDb, type FakeTables } from '@/lib/flows/fake-db.test-helper';

const h = vi.hoisted(() => ({
  ctx: null as {
    accountId: string;
    userId: string;
    role: string;
    supabase: unknown;
  } | null,
  requireRole: vi.fn(),
}));

vi.mock('@/lib/auth/account', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth/account')>(
    '@/lib/auth/account',
  );
  return {
    ...actual,
    requireRole: (...args: unknown[]) => h.requireRole(...args),
  };
});

import { ForbiddenError } from '@/lib/auth/account';

import { GET } from './route';

const DAY = 24 * 60 * 60 * 1000;
const ACCOUNT_ID = 'b1a9e636-660d-4119-9bd2-bf7a729d7431';

function makeCtx(tables: FakeTables, failing: string[] = []) {
  return {
    accountId: ACCOUNT_ID,
    userId: 'meera-1',
    role: 'viewer',
    supabase: createFakeDb(tables, new Set(failing)) as unknown as SupabaseClient,
  };
}

function seedBilling(overrides: Record<string, unknown> = {}) {
  return {
    account_id: ACCOUNT_ID,
    plan: 'Growth',
    monthly_fee: 4999,
    currency: 'INR',
    status: 'active',
    period_end: new Date(Date.now() + 10 * DAY).toISOString(),
    grace_days: 3,
    notes: 'INTERNAL: client haggles, never show this',
    suspended_at: null,
    suspended_reason: null,
    ...overrides,
  };
}

function seedPayments() {
  return [
    {
      id: 'pay-1',
      account_id: ACCOUNT_ID,
      amount: 4999,
      currency: 'INR',
      method: 'upi',
      reference: 'UTR-001',
      notes: 'INTERNAL ledger note',
      paid_at: '2026-06-01T10:00:00.000Z',
      period_start: '2026-06-01T10:00:00.000Z',
      period_end: '2026-07-01T10:00:00.000Z',
      recorded_by: 'admin-1',
      created_at: '2026-06-01T10:00:00.000Z',
    },
    {
      id: 'pay-2',
      account_id: 'another-account',
      amount: 999,
      currency: 'INR',
      method: 'cash',
      reference: null,
      notes: null,
      paid_at: '2026-06-02T10:00:00.000Z',
      period_start: null,
      period_end: null,
      recorded_by: 'admin-1',
      created_at: '2026-06-02T10:00:00.000Z',
    },
  ];
}

beforeEach(() => {
  h.ctx = makeCtx({
    account_billing: [seedBilling()],
    billing_payments: seedPayments(),
  });
  h.requireRole.mockReset();
  h.requireRole.mockImplementation(async () => h.ctx);
});

describe('GET /api/billing', () => {
  it('requires at least viewer role and maps auth failures to their status', async () => {
    await GET();
    expect(h.requireRole).toHaveBeenCalledWith('viewer');

    h.requireRole.mockRejectedValueOnce(new ForbiddenError('Insufficient role'));
    const forbidden = await GET();
    expect(forbidden.status).toBe(403);

    h.requireRole.mockRejectedValueOnce(new Error('kaboom'));
    const boom = await GET();
    expect(boom.status).toBe(500);
  });

  it('returns the plan, fee and effective state for an active workspace', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      inGrace: false,
      isOverdue: false,
      plan: 'Growth',
      monthlyFee: 4999,
      currency: 'INR',
      graceDays: 3,
    });
  });

  it('strips internal agency notes from billing and payment rows', async () => {
    const res = await GET();
    const body = await res.json();
    expect(body.billing).not.toHaveProperty('notes');
    expect(JSON.stringify(body)).not.toContain('INTERNAL');

    expect(body.payments).toHaveLength(1);
    expect(body.payments[0]).toEqual({
      id: 'pay-1',
      amount: 4999,
      currency: 'INR',
      method: 'upi',
      reference: 'UTR-001',
      paid_at: '2026-06-01T10:00:00.000Z',
      period_start: '2026-06-01T10:00:00.000Z',
      period_end: '2026-07-01T10:00:00.000Z',
    });
    expect(body.payments[0]).not.toHaveProperty('notes');
    expect(body.payments[0]).not.toHaveProperty('recorded_by');
  });

  it('reports overdue + inGrace inside the grace window, and suspended past grace', async () => {
    h.ctx = makeCtx({
      account_billing: [
        seedBilling({
          period_end: new Date(Date.now() - 1 * DAY).toISOString(),
        }),
      ],
      billing_payments: [],
    });
    let body = await (await GET()).json();
    expect(body.billing).toMatchObject({
      status: 'overdue',
      blocked: false,
      inGrace: true,
      isOverdue: true,
    });

    h.ctx = makeCtx({
      account_billing: [
        seedBilling({
          period_end: new Date(Date.now() - 10 * DAY).toISOString(),
        }),
      ],
      billing_payments: [],
    });
    body = await (await GET()).json();
    expect(body.billing).toMatchObject({
      status: 'suspended',
      storedStatus: 'active',
      blocked: true,
      inGrace: false,
    });
  });

  it('reports a manual suspension with its reason', async () => {
    h.ctx = makeCtx({
      account_billing: [
        seedBilling({
          status: 'suspended',
          suspended_at: new Date(Date.now() - DAY).toISOString(),
          suspended_reason: 'manual',
        }),
      ],
      billing_payments: [],
    });
    const body = await (await GET()).json();
    expect(body.billing).toMatchObject({
      status: 'suspended',
      storedStatus: 'suspended',
      blocked: true,
      suspendedReason: 'manual',
      inGrace: false,
    });
  });

  it('returns an active unbilled state with no payments when no billing row exists', async () => {
    h.ctx = makeCtx({ account_billing: [], billing_payments: [] });
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      blocked: false,
      plan: null,
      monthlyFee: 0,
      periodEnd: null,
    });
    expect(body.payments).toEqual([]);
  });

  it('fails open when billing lookups error (still 200, active, empty payments)', async () => {
    h.ctx = makeCtx(
      { account_billing: [], billing_payments: [] },
      ['account_billing', 'billing_payments'],
    );
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      blocked: false,
      periodEnd: null,
    });
    expect(body.payments).toEqual([]);
  });

  it('still returns billing when only the payment history lookup fails', async () => {
    h.ctx = makeCtx(
      {
        account_billing: [seedBilling({ plan: 'Starter', monthly_fee: 1999 })],
        billing_payments: seedPayments(),
      },
      ['billing_payments'],
    );
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing.plan).toBe('Starter');
    expect(body.payments).toEqual([]);
  });
});
