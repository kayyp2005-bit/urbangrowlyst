import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeTables } from '@/lib/flows/fake-db.test-helper';

type RpcResult = {
  data: unknown;
  error: { code?: string; message: string } | null;
};

const h = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  session: { ok: false } as
    | { ok: true; user: { id: string; email: string } }
    | { ok: false },
  rpc: vi.fn<(name: string, args: Record<string, unknown>) => Promise<RpcResult>>(
    async () => ({ data: null, error: null }),
  ),
}));

vi.mock('@/lib/flows/admin-client', async () => {
  const { createFakeDb } = await import('@/lib/flows/fake-db.test-helper');
  return {
    supabaseAdmin: () => ({
      ...createFakeDb(h.tables as FakeTables),
      rpc: (name: string, args: Record<string, unknown>) => h.rpc(name, args),
    }),
  };
});

vi.mock('@/lib/auth/session-user', () => ({
  getSessionUser: async () => h.session,
}));

import { addMonths } from '@/lib/agency/billing';
import { __resetRateLimitForTests } from '@/lib/rate-limit';

import { POST } from './route';

const DAY = 24 * 60 * 60 * 1000;
const DEMO_ID = 'b1a9e636-660d-4119-9bd2-bf7a729d7431';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const ADMIN_ID = 'c4fae186-9816-4533-a0bd-5fd4e030a711';

const ADMIN_SESSION = {
  ok: true as const,
  user: { id: ADMIN_ID, email: 'admin@urbangrowlyst.local' },
};
const CLIENT_SESSION = {
  ok: true as const,
  user: { id: 'meera-1', email: 'owner@sugarandcrumb.demo' },
};

const ORIGINAL_ENV = process.env.AGENCY_ADMIN_EMAILS;

let defaultRpc: typeof h.rpc;

function seed(billing: Record<string, unknown> = {}) {
  h.tables = {
    accounts: [{ id: DEMO_ID, name: 'Sugar & Crumb Cake Studio' }],
    account_billing: [
      {
        account_id: DEMO_ID,
        plan: 'Growth',
        monthly_fee: 4999,
        currency: 'INR',
        status: 'active',
        period_end: new Date(Date.now() + 10 * DAY).toISOString(),
        grace_days: 3,
        suspended_at: null,
        suspended_reason: null,
        ...billing,
      },
    ],
    billing_payments: [],
  };
}

function post(id: string, body: unknown) {
  return POST(
    new Request(`http://t/api/agency/accounts/${id}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

beforeEach(() => {
  __resetRateLimitForTests();
  process.env.AGENCY_ADMIN_EMAILS = 'admin@urbangrowlyst.local';
  h.session = ADMIN_SESSION;
  seed();
  defaultRpc = vi.fn(async (name: string, args: Record<string, unknown>) => {
    if (name !== 'record_billing_payment') return { data: null, error: null };
    const row = h.tables.account_billing.find(
      (r) => r.account_id === args.p_account_id,
    );
    if (!row) {
      return {
        data: null,
        error: { code: 'P0002', message: 'account_not_found' },
      };
    }
    const now = new Date();
    const storedEnd = row.period_end
      ? new Date(row.period_end as string)
      : null;
    const base =
      storedEnd && storedEnd.getTime() > now.getTime() ? storedEnd : now;
    const periodStart =
      (args.p_period_start as string | null) ?? base.toISOString();
    const periodEnd =
      (args.p_period_end as string | null) ??
      addMonths(base, args.p_months as number).toISOString();
    const paidAt = (args.p_paid_at as string | null) ?? now.toISOString();
    const id = 'pay-new';
    h.tables.billing_payments.push({
      id,
      account_id: args.p_account_id,
      amount: args.p_amount,
      currency: args.p_currency,
      method: args.p_method,
      reference: args.p_reference,
      notes: args.p_notes,
      paid_at: paidAt,
      period_start: periodStart,
      period_end: periodEnd,
      recorded_by: args.p_recorded_by,
    });
    row.status = 'active';
    row.period_end = periodEnd;
    row.suspended_at = null;
    row.suspended_reason = null;
    return { data: id, error: null };
  });
  h.rpc.mockReset();
  h.rpc.mockImplementation((name, args) => defaultRpc(name, args));
});

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.AGENCY_ADMIN_EMAILS;
  else process.env.AGENCY_ADMIN_EMAILS = ORIGINAL_ENV;
});

describe('POST /api/agency/accounts/[id]/payments', () => {
  it('rejects signed-out callers (401) and client owners (403) without recording', async () => {
    h.session = { ok: false };
    expect((await post(DEMO_ID, { amount: 4999, method: 'upi' })).status).toBe(
      401,
    );

    h.session = CLIENT_SESSION;
    expect((await post(DEMO_ID, { amount: 4999, method: 'upi' })).status).toBe(
      403,
    );
    expect(h.rpc).not.toHaveBeenCalled();
    expect(h.tables.billing_payments).toHaveLength(0);
  });

  it('returns 404 for malformed or unknown workspace ids', async () => {
    expect((await post('nope', { amount: 100, method: 'upi' })).status).toBe(404);

    // Remove the account row so the explicit lookup misses.
    h.tables.accounts = [];
    expect((await post(UNKNOWN_ID, { amount: 100, method: 'upi' })).status).toBe(
      404,
    );
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it('validates amount, method and periodEnd before touching the RPC', async () => {
    expect((await post(DEMO_ID, { amount: 0, method: 'upi' })).status).toBe(400);
    expect((await post(DEMO_ID, { amount: -5, method: 'upi' })).status).toBe(400);
    expect((await post(DEMO_ID, { amount: 100, method: 'gold' })).status).toBe(
      400,
    );
    expect(
      (await post(DEMO_ID, { amount: 100, method: 'upi', periodEnd: '2020-01-01' }))
        .status,
    ).toBe(400);
    expect(
      (await post(DEMO_ID, { amount: 100, method: 'upi', months: 0 })).status,
    ).toBe(400);
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it('extends the period by one month from a future period_end and returns the reactivated billing state', async () => {
    const base = new Date(Date.now() + 10 * DAY).toISOString();
    seed({ period_end: base });
    const expectedEnd = addMonths(new Date(base), 1).toISOString();

    const res = await post(DEMO_ID, {
      amount: 4999,
      method: 'upi',
      reference: ' UTR-123 ',
      notes: ' June installment ',
      paidAt: '2026-12-01',
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.payment).toEqual({ id: 'pay-new' });
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      periodEnd: expectedEnd,
      suspendedAt: null,
      suspendedReason: null,
    });

    expect(h.rpc).toHaveBeenCalledTimes(1);
    expect(h.rpc).toHaveBeenCalledWith('record_billing_payment', {
      p_account_id: DEMO_ID,
      p_amount: 4999,
      p_currency: 'INR',
      p_method: 'upi',
      p_reference: 'UTR-123',
      p_notes: 'June installment',
      p_paid_at: '2026-12-01T23:59:59.999Z',
      p_period_start: null,
      p_period_end: null,
      p_months: 1,
      p_recorded_by: ADMIN_ID,
    });

    expect(h.tables.billing_payments).toHaveLength(1);
    expect(h.tables.billing_payments[0]).toMatchObject({
      id: 'pay-new',
      amount: 4999,
      method: 'upi',
      recorded_by: ADMIN_ID,
      period_start: base,
      period_end: expectedEnd,
    });
  });

  it('starts the new period from now when the old period already ended and reactivates an auto-suspended workspace', async () => {
    const pastEnd = new Date(Date.now() - 10 * DAY).toISOString();
    seed({
      status: 'suspended',
      suspended_reason: 'auto_overdue',
      suspended_at: new Date(Date.now() - DAY).toISOString(),
      period_end: pastEnd,
    });

    const before = Date.now();
    const res = await post(DEMO_ID, { amount: 4999, method: 'bank_transfer' });
    const after = Date.now();
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      suspendedReason: null,
    });

    const args = h.rpc.mock.calls[0][1];
    expect(args.p_period_start).toBeNull();
    expect(args.p_period_end).toBeNull();
    expect(args.p_months).toBe(1);

    const payment = h.tables.billing_payments[0];
    const start = new Date(payment.period_start as string).getTime();
    expect(start).toBeGreaterThanOrEqual(before);
    expect(start).toBeLessThanOrEqual(after);
    const expectedEnd = addMonths(
      new Date(payment.period_start as string),
      1,
    );
    expect(payment.period_end).toBe(expectedEnd.toISOString());
    expect(body.billing.periodEnd).toBe(expectedEnd.toISOString());
    expect(h.tables.account_billing[0].status).toBe('active');
    expect(h.tables.account_billing[0].suspended_reason).toBeNull();

    // Paid-at defaults to "now" when omitted.
    expect(args.p_paid_at).toBeNull();
    const paidAt = new Date(payment.paid_at as string).getTime();
    expect(paidAt).toBeGreaterThanOrEqual(before);
    expect(paidAt).toBeLessThanOrEqual(after);
  });

  it('honours an explicit months count', async () => {
    const base = new Date(Date.now() + 10 * DAY).toISOString();
    seed({ period_end: base });
    const res = await post(DEMO_ID, {
      amount: 14997,
      method: 'bank_transfer',
      months: 3,
    });
    expect(res.status).toBe(201);
    const args = h.rpc.mock.calls[0][1];
    expect(args.p_months).toBe(3);
    expect(args.p_period_start).toBeNull();
    expect(args.p_period_end).toBeNull();
    const body = await res.json();
    expect(body.billing.periodEnd).toBe(
      addMonths(new Date(base), 3).toISOString(),
    );
  });

  it('honours an explicit periodEnd override (end-of-day UTC for bare dates)', async () => {
    const base = new Date(Date.now() + 10 * DAY).toISOString();
    seed({ period_end: base });
    const res = await post(DEMO_ID, {
      amount: 4999,
      method: 'upi',
      months: 12,
      periodEnd: '2099-03-31',
    });
    expect(res.status).toBe(201);
    const args = h.rpc.mock.calls[0][1];
    expect(args.p_period_end).toBe('2099-03-31T23:59:59.999Z');
    expect(args.p_period_start).toBeNull();
    expect(args.p_months).toBe(12);
    const body = await res.json();
    expect(body.billing.periodEnd).toBe('2099-03-31T23:59:59.999Z');
    expect(h.tables.billing_payments[0].period_start).toBe(base);
  });

  it('uses the billing row currency and rounds the amount', async () => {
    seed({ currency: 'USD' });
    const res = await post(DEMO_ID, { amount: '99.999', method: 'card' });
    expect(res.status).toBe(201);
    const args = h.rpc.mock.calls[0][1];
    expect(args.p_currency).toBe('USD');
    expect(args.p_amount).toBe(100);
  });

  it('accepts a workspace with no billing row yet (defaults to INR, active)', async () => {
    h.tables.account_billing = [];
    let createdEnd: string | null = null;
    h.rpc.mockImplementation(async (name, args) => {
      if (name !== 'record_billing_payment') return { data: null, error: null };
      const end =
        (args.p_period_end as string | null) ??
        addMonths(new Date(), args.p_months as number).toISOString();
      createdEnd = end;
      h.tables.account_billing.push({
        account_id: args.p_account_id,
        currency: 'INR',
        status: 'active',
        period_end: end,
        grace_days: 3,
      });
      return { data: 'pay-new', error: null };
    });
    const res = await post(DEMO_ID, { amount: 100, method: 'cash' });
    expect(res.status).toBe(201);
    const args = h.rpc.mock.calls[0][1];
    expect(args.p_currency).toBe('INR');
    expect(args.p_period_start).toBeNull();
    expect(args.p_period_end).toBeNull();
    expect(args.p_months).toBe(1);
    const body = await res.json();
    expect(body.billing.status).toBe('active');
    expect(createdEnd).not.toBeNull();
    expect(body.billing.periodEnd).toBe(createdEnd);
  });

  it('maps the account_not_found RPC error to 404', async () => {
    h.rpc.mockImplementation(async (name) =>
      name === 'record_billing_payment'
        ? {
            data: null,
            error: { code: 'P0002', message: 'account_not_found' },
          }
        : { data: null, error: null },
    );
    const res = await post(DEMO_ID, { amount: 100, method: 'upi' });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Workspace not found' });
  });

  it('returns 500 when the RPC fails unexpectedly', async () => {
    h.rpc.mockImplementation(async (name) =>
      name === 'record_billing_payment'
        ? { data: null, error: { code: 'XX000', message: 'boom' } }
        : { data: null, error: null },
    );
    const res = await post(DEMO_ID, { amount: 100, method: 'upi' });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to record payment' });
  });
});
