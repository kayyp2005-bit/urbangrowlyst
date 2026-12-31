import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeTables } from '@/lib/flows/fake-db.test-helper';

type RpcFn = (
  name: string,
  args: Record<string, unknown>,
) => Promise<{ data: unknown; error: unknown }>;

const h = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  failingTables: new Set<string>(),
  session: { ok: false } as
    | { ok: true; user: { id: string; email: string } }
    | { ok: false },
  rpc: vi.fn<(name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>>(
    async () => ({ data: [], error: null }),
  ),
  getUserById: vi.fn(async (id: string) => ({
    data: { user: { id, email: 'auth-fallback@sugarandcrumb.demo' } },
    error: null,
  })),
  deleteUser: vi.fn<
    (id: string) => Promise<{
      data: unknown;
      error: { message: string; status?: number } | null;
    }>
  >(async () => ({ data: {}, error: null })),
}));

vi.mock('@/lib/flows/admin-client', async () => {
  const { createFakeDb } = await import('@/lib/flows/fake-db.test-helper');
  return {
    supabaseAdmin: () => ({
      ...createFakeDb(h.tables as FakeTables, h.failingTables),
      rpc: (name: string, args: Record<string, unknown>) => h.rpc(name, args),
      auth: { admin: { getUserById: h.getUserById, deleteUser: h.deleteUser } },
    }),
  };
});

vi.mock('@/lib/auth/session-user', () => ({
  getSessionUser: async () => h.session,
}));

import { __resetRateLimitForTests } from '@/lib/rate-limit';

import { DELETE, GET, PATCH } from './route';

const DAY = 24 * 60 * 60 * 1000;
const DEMO_ID = 'b1a9e636-660d-4119-9bd2-bf7a729d7431';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const OWNER_ID = '2edbf94d-b4f4-45f4-9758-abf8750d44a1';
const STAFF_ID = '11111111-2222-4333-8444-555555555555';
const ADMIN_EMAIL = 'admin@urbangrowlyst.local';

const ADMIN_SESSION = {
  ok: true as const,
  user: { id: 'admin-1', email: ADMIN_EMAIL },
};
const CLIENT_SESSION = {
  ok: true as const,
  user: { id: OWNER_ID, email: 'owner@sugarandcrumb.demo' },
};

const ORIGINAL_ENV = process.env.AGENCY_ADMIN_EMAILS;

function futureIso(days = 10): string {
  return new Date(Date.now() + days * DAY).toISOString();
}

function seed(billing?: Record<string, unknown> | null) {
  h.tables = {
    accounts: [
      {
        id: DEMO_ID,
        name: 'Sugar & Crumb Cake Studio',
        owner_user_id: OWNER_ID,
        created_at: '2026-02-01T00:00:00.000Z',
        default_currency: 'INR',
      },
    ],
    profiles: [
      {
        user_id: OWNER_ID,
        full_name: 'Meera Kapoor',
        email: 'owner@sugarandcrumb.demo',
        account_role: 'owner',
        account_id: DEMO_ID,
      },
      {
        user_id: STAFF_ID,
        full_name: 'Rohan Deshmukh',
        email: 'rohan@sugarandcrumb.demo',
        account_role: 'agent',
        account_id: DEMO_ID,
      },
    ],
    account_billing:
      billing === null
        ? []
        : [
            {
              account_id: DEMO_ID,
              plan: 'Growth',
              monthly_fee: 4999,
              currency: 'INR',
              status: 'active',
              period_end: futureIso(),
              grace_days: 3,
              notes: 'pays on the 5th',
              suspended_at: null,
              suspended_reason: null,
              ...(billing ?? {}),
            },
          ],
    billing_payments: [
      {
        id: 'pay-1',
        account_id: DEMO_ID,
        amount: 4999,
        currency: 'INR',
        method: 'upi',
        reference: 'UTR-001',
        notes: 'first installment',
        paid_at: '2026-06-01T10:00:00.000Z',
        period_start: '2026-06-01T10:00:00.000Z',
        period_end: futureIso(10),
        recorded_by: 'admin-1',
        created_at: '2026-06-01T10:00:00.000Z',
      },
    ],
  };
  h.rpc = vi.fn<RpcFn>(async (name, args) => {
    if (name !== 'agency_account_usage') return { data: [], error: null };
    if (args.p_account_id !== DEMO_ID) return { data: [], error: null };
    return {
      data: [
        {
          account_id: DEMO_ID,
          members: 3,
          contacts: 18,
          conversations: 5,
          messages_30d: 120,
        },
      ],
      error: null,
    };
  });
}

function get(id: string) {
  return GET(new Request(`http://t/api/agency/accounts/${id}`), {
    params: Promise.resolve({ id }),
  });
}

function patch(id: string, body: unknown) {
  return PATCH(
    new Request(`http://t/api/agency/accounts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

function del(id: string) {
  return DELETE(
    new Request(`http://t/api/agency/accounts/${id}`, { method: 'DELETE' }),
    { params: Promise.resolve({ id }) },
  );
}

function storedBilling() {
  return h.tables.account_billing.find((r) => r.account_id === DEMO_ID);
}

beforeEach(() => {
  process.env.AGENCY_ADMIN_EMAILS = ADMIN_EMAIL;
  h.session = ADMIN_SESSION;
  h.getUserById.mockClear();
  h.deleteUser.mockReset();
  h.deleteUser.mockResolvedValue({ data: {}, error: null });
  h.failingTables.clear();
  __resetRateLimitForTests();
  seed();
});

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.AGENCY_ADMIN_EMAILS;
  else process.env.AGENCY_ADMIN_EMAILS = ORIGINAL_ENV;
});

describe('GET /api/agency/accounts/[id]', () => {
  it('rejects signed-out callers (401) and client owners (403)', async () => {
    h.session = { ok: false };
    expect((await get(DEMO_ID)).status).toBe(401);

    h.session = CLIENT_SESSION;
    expect((await get(DEMO_ID)).status).toBe(403);
  });

  it('returns 404 for malformed or unknown workspace ids', async () => {
    expect((await get('not-a-uuid')).status).toBe(404);
    expect((await get(UNKNOWN_ID)).status).toBe(404);
  });

  it('returns the full workspace detail for the agency admin', async () => {
    const res = await get(DEMO_ID);
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.account).toMatchObject({
      id: DEMO_ID,
      name: 'Sugar & Crumb Cake Studio',
      ownerUserId: OWNER_ID,
      defaultCurrency: 'INR',
    });
    expect(body.owner).toEqual({
      userId: OWNER_ID,
      name: 'Meera Kapoor',
      email: 'owner@sugarandcrumb.demo',
    });
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      plan: 'Growth',
      monthlyFee: 4999,
      currency: 'INR',
      notes: 'pays on the 5th',
    });
    expect(body.usage).toEqual({
      members: 3,
      contacts: 18,
      conversations: 5,
      messages30d: 120,
    });
    expect(body.members).toHaveLength(2);
    expect(body.members).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: OWNER_ID,
          name: 'Meera Kapoor',
          email: 'owner@sugarandcrumb.demo',
          accountRole: 'owner',
        }),
        expect.objectContaining({ userId: STAFF_ID, accountRole: 'agent' }),
      ]),
    );
    expect(body.payments).toHaveLength(1);
    expect(body.payments[0]).toMatchObject({
      id: 'pay-1',
      amount: 4999,
      currency: 'INR',
      method: 'upi',
      reference: 'UTR-001',
      notes: 'first installment',
      paidAt: '2026-06-01T10:00:00.000Z',
    });
    expect(h.rpc).toHaveBeenCalledWith('agency_account_usage', {
      p_account_id: DEMO_ID,
    });
  });

  it('falls back to the auth user for the owner email when the profile lacks one', async () => {
    h.tables.profiles = (h.tables.profiles ?? []).map((p) =>
      p.user_id === OWNER_ID ? { ...p, email: null } : p,
    );
    const res = await get(DEMO_ID);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.owner.email).toBe('auth-fallback@sugarandcrumb.demo');
    expect(h.getUserById).toHaveBeenCalledWith(OWNER_ID);
  });

  it('returns an unbilled active state when the workspace has no billing row', async () => {
    seed(null);
    const res = await get(DEMO_ID);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      plan: null,
      monthlyFee: 0,
      periodEnd: null,
    });
  });
});

describe('PATCH /api/agency/accounts/[id]', () => {
  it('rejects signed-out callers (401) and client owners (403) without writing', async () => {
    h.session = { ok: false };
    expect((await patch(DEMO_ID, { status: 'suspended' })).status).toBe(401);

    h.session = CLIENT_SESSION;
    expect((await patch(DEMO_ID, { status: 'suspended' })).status).toBe(403);
    expect(storedBilling()?.status).toBe('active');
  });

  it('returns 404 for malformed or unknown ids and 400 for invalid bodies', async () => {
    expect((await patch('nope', { status: 'suspended' })).status).toBe(404);
    expect((await patch(UNKNOWN_ID, { status: 'suspended' })).status).toBe(404);

    expect((await patch(DEMO_ID, {})).status).toBe(400);
    expect((await patch(DEMO_ID, { monthlyFee: -5 })).status).toBe(400);
    expect((await patch(DEMO_ID, { status: 'overdue' })).status).toBe(400);
    expect((await patch(DEMO_ID, { periodEnd: 'soon' })).status).toBe(400);
    expect(storedBilling()?.status).toBe('active');
  });

  it('suspends a workspace manually and records when/why', async () => {
    const before = Date.now();
    const res = await patch(DEMO_ID, { status: 'suspended' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'suspended',
      storedStatus: 'suspended',
      blocked: true,
      suspendedReason: 'manual',
    });
    expect(typeof body.billing.suspendedAt).toBe('string');
    expect(new Date(body.billing.suspendedAt).getTime()).toBeGreaterThanOrEqual(
      before,
    );

    const row = storedBilling();
    expect(row).toMatchObject({
      status: 'suspended',
      suspended_reason: 'manual',
    });
    expect(typeof row?.suspended_at).toBe('string');
    // Plan fields are untouched by the status toggle.
    expect(row?.plan).toBe('Growth');
    expect(row?.monthly_fee).toBe(4999);
  });

  it('reactivates a manually suspended workspace and clears suspension fields', async () => {
    seed({
      status: 'suspended',
      suspended_at: '2026-06-01T00:00:00.000Z',
      suspended_reason: 'manual',
    });
    const res = await patch(DEMO_ID, { status: 'active' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      suspendedAt: null,
      suspendedReason: null,
    });
    expect(storedBilling()).toMatchObject({
      status: 'active',
      suspended_at: null,
      suspended_reason: null,
    });
  });

  it('implicitly reactivates an auto-overdue suspension when the period is extended past now', async () => {
    seed({
      status: 'suspended',
      suspended_at: '2026-06-01T00:00:00.000Z',
      suspended_reason: 'auto_overdue',
      period_end: new Date(Date.now() - 10 * DAY).toISOString(),
    });
    const res = await patch(DEMO_ID, { periodEnd: '2099-12-31' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      periodEnd: '2099-12-31T23:59:59.999Z',
      suspendedAt: null,
      suspendedReason: null,
    });
    expect(storedBilling()).toMatchObject({
      status: 'active',
      suspended_at: null,
      suspended_reason: null,
      period_end: '2099-12-31T23:59:59.999Z',
    });
  });

  it('implicitly reactivates an auto-overdue suspension when the expiry is removed', async () => {
    seed({
      status: 'suspended',
      suspended_reason: 'auto_overdue',
      suspended_at: '2026-06-01T00:00:00.000Z',
      period_end: new Date(Date.now() - 10 * DAY).toISOString(),
    });
    const res = await patch(DEMO_ID, { periodEnd: null });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      periodEnd: null,
      suspendedReason: null,
    });
  });

  it('keeps a manual suspension when the period is extended or edited', async () => {
    seed({
      status: 'suspended',
      suspended_at: '2026-06-01T00:00:00.000Z',
      suspended_reason: 'manual',
    });
    const res = await patch(DEMO_ID, { periodEnd: '2099-12-31' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'suspended',
      storedStatus: 'suspended',
      blocked: true,
      suspendedReason: 'manual',
      suspendedAt: '2026-06-01T00:00:00.000Z',
    });
    expect(storedBilling()?.status).toBe('suspended');
  });

  it('keeps an auto-overdue suspension when the period is still in the past', async () => {
    const past = new Date(Date.now() - 10 * DAY).toISOString();
    seed({
      status: 'suspended',
      suspended_reason: 'auto_overdue',
      suspended_at: '2026-06-01T00:00:00.000Z',
      period_end: past,
    });
    const res = await patch(DEMO_ID, { notes: 'still chasing payment' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'suspended',
      blocked: true,
      suspendedReason: 'auto_overdue',
      notes: 'still chasing payment',
    });
  });

  it('creates the billing row with defaults for a never-billed workspace', async () => {
    seed(null);
    const res = await patch(DEMO_ID, {
      plan: 'Starter',
      monthlyFee: '2999.5',
      graceDays: 5,
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      plan: 'Starter',
      monthlyFee: 2999.5,
      currency: 'INR',
      graceDays: 5,
      periodEnd: null,
    });
    const row = storedBilling();
    expect(row).toMatchObject({
      account_id: DEMO_ID,
      plan: 'Starter',
      monthly_fee: 2999.5,
      currency: 'INR',
      status: 'active',
      grace_days: 5,
      period_end: null,
    });
  });

  it('updates only the fields present in the patch and preserves the rest', async () => {
    const originalPeriodEnd = storedBilling()?.period_end;
    const res = await patch(DEMO_ID, {
      notes: '  called on Friday  ',
      currency: 'usd',
      graceDays: '7',
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      plan: 'Growth',
      monthlyFee: 4999,
      currency: 'USD',
      graceDays: 7,
      notes: 'called on Friday',
      periodEnd: originalPeriodEnd,
      status: 'active',
    });
    expect(storedBilling()).toMatchObject({
      plan: 'Growth',
      monthly_fee: 4999,
      currency: 'USD',
      grace_days: 7,
      notes: 'called on Friday',
      period_end: originalPeriodEnd,
    });
  });

  it('clears internal notes when sent as blank and periodEnd when sent as null', async () => {
    const res = await patch(DEMO_ID, { notes: '', periodEnd: null });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing.notes).toBeNull();
    expect(body.billing.periodEnd).toBeNull();
    expect(storedBilling()).toMatchObject({
      notes: null,
      period_end: null,
      status: 'active',
    });
  });

  it('derives overdue/blocked state on read even if the stored row still says active', async () => {
    seed({
      status: 'active',
      period_end: new Date(Date.now() - 10 * DAY).toISOString(),
      grace_days: 3,
    });
    const res = await patch(DEMO_ID, { notes: 'untouched status' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.billing).toMatchObject({
      status: 'suspended',
      storedStatus: 'active',
      blocked: true,
      isOverdue: true,
    });
  });
});

describe('DELETE /api/agency/accounts/[id]', () => {
  it('rejects signed-out callers (401) and client owners (403) without deleting', async () => {
    h.session = { ok: false };
    expect((await del(DEMO_ID)).status).toBe(401);

    h.session = CLIENT_SESSION;
    expect((await del(DEMO_ID)).status).toBe(403);
    expect(h.tables.accounts?.some((a) => a.id === DEMO_ID)).toBe(true);
    expect(h.deleteUser).not.toHaveBeenCalled();
  });

  it('returns 404 for malformed or unknown workspace ids', async () => {
    expect((await del('not-a-uuid')).status).toBe(404);
    expect((await del(UNKNOWN_ID)).status).toBe(404);
    expect(h.deleteUser).not.toHaveBeenCalled();
  });

  it('deletes the workspace and every member login, owner included', async () => {
    const res = await del(DEMO_ID);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, loginsDeleted: 2 });

    // The real database cascades every account-owned table from accounts;
    // the fake DB only removes the account row itself.
    expect(h.tables.accounts?.some((a) => a.id === DEMO_ID)).toBe(false);
    expect(h.tables.accounts?.some((a) => a.id === UNKNOWN_ID)).toBe(false);

    expect(h.deleteUser).toHaveBeenCalledTimes(2);
    expect(h.deleteUser).toHaveBeenCalledWith(OWNER_ID);
    expect(h.deleteUser).toHaveBeenCalledWith(STAFF_ID);
  });

  it('refuses to delete a workspace the caller is a member of', async () => {
    process.env.AGENCY_ADMIN_EMAILS = `${ADMIN_EMAIL},owner@sugarandcrumb.demo`;
    h.session = {
      ok: true,
      user: { id: OWNER_ID, email: 'owner@sugarandcrumb.demo' },
    };
    const res = await del(DEMO_ID);
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toMatchObject({
      error: expect.stringMatching(/member/i),
    });
    expect(h.tables.accounts?.some((a) => a.id === DEMO_ID)).toBe(true);
    expect(h.deleteUser).not.toHaveBeenCalled();
  });

  it('refuses to delete a workspace owned by another agency administrator', async () => {
    process.env.AGENCY_ADMIN_EMAILS = `${ADMIN_EMAIL},owner@sugarandcrumb.demo`;
    const res = await del(DEMO_ID);
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toMatchObject({
      error: expect.stringMatching(/agency administrator/i),
    });
    expect(h.tables.accounts?.some((a) => a.id === DEMO_ID)).toBe(true);
    expect(h.deleteUser).not.toHaveBeenCalled();
  });

  it('checks the auth user email when a member profile has no email', async () => {
    process.env.AGENCY_ADMIN_EMAILS = `${ADMIN_EMAIL},owner@sugarandcrumb.demo`;
    h.tables.profiles = (h.tables.profiles ?? []).map((p) =>
      p.user_id === OWNER_ID ? { ...p, email: null } : p,
    );
    h.getUserById.mockResolvedValueOnce({
      data: { user: { id: OWNER_ID, email: 'owner@sugarandcrumb.demo' } },
      error: null,
    });
    const res = await del(DEMO_ID);
    expect(res.status).toBe(409);
    expect(h.getUserById).toHaveBeenCalledWith(OWNER_ID);
    expect(h.deleteUser).not.toHaveBeenCalled();
  });

  it('deletes nothing when the member lookup fails', async () => {
    h.failingTables.add('profiles');
    const res = await del(DEMO_ID);
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toMatchObject({
      error: 'Failed to delete the client workspace',
    });
    expect(h.tables.accounts?.some((a) => a.id === DEMO_ID)).toBe(true);
    expect(h.deleteUser).not.toHaveBeenCalled();
  });

  it('reports leftover logins when an auth user cannot be removed after the workspace is gone', async () => {
    h.deleteUser.mockImplementation(async (id: string) =>
      id === STAFF_ID
        ? { data: null, error: { message: 'Auth service unavailable' } }
        : { data: {}, error: null },
    );
    const res = await del(DEMO_ID);
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.workspaceDeleted).toBe(true);
    expect(body.error).toMatch(/logins could not be removed/i);
    expect(h.tables.accounts?.some((a) => a.id === DEMO_ID)).toBe(false);
    expect(h.deleteUser).toHaveBeenCalledWith(OWNER_ID);
    expect(h.deleteUser).toHaveBeenCalledWith(STAFF_ID);
  });

  it('treats an auth user that is already gone as deleted', async () => {
    h.deleteUser.mockImplementationOnce(async () => ({
      data: null,
      error: { message: 'User not found', status: 404 },
    }));
    const res = await del(DEMO_ID);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, loginsDeleted: 2 });
  });

  it('rate limits repeated delete attempts per admin', async () => {
    for (let i = 0; i < 30; i++) {
      expect((await del('not-a-uuid')).status).toBe(404);
    }
    expect((await del('not-a-uuid')).status).toBe(429);
    expect(h.deleteUser).not.toHaveBeenCalled();
  });
});
