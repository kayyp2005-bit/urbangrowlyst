import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeTables } from '@/lib/flows/fake-db.test-helper';

const h = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  session: { ok: false } as
    | { ok: true; user: { id: string; email: string } }
    | { ok: false },
  rpc: vi.fn<(name: string, args: unknown) => Promise<{ data: unknown; error: unknown }>>(
    async () => ({ data: [], error: null }),
  ),
}));

vi.mock('@/lib/flows/admin-client', async () => {
  const { createFakeDb } = await import('@/lib/flows/fake-db.test-helper');
  return {
    supabaseAdmin: () => ({
      ...createFakeDb(h.tables as FakeTables),
      rpc: (name: string, args: unknown) => h.rpc(name, args),
    }),
  };
});

vi.mock('@/lib/auth/session-user', () => ({
  getSessionUser: async () => h.session,
}));

import { GET } from './route';

const DAY = 24 * 60 * 60 * 1000;
const ADMIN_EMAIL = 'admin@urbangrowlyst.local';
const ADMIN_SESSION = {
  ok: true as const,
  user: { id: 'admin-1', email: ADMIN_EMAIL },
};
const CLIENT_SESSION = {
  ok: true as const,
  user: { id: 'meera-1', email: 'owner@sugarandcrumb.demo' },
};

const ORIGINAL_ENV = process.env.AGENCY_ADMIN_EMAILS;

function seed() {
  const future = new Date(Date.now() + 10 * DAY).toISOString();
  const pastGrace = new Date(Date.now() - 10 * DAY).toISOString();
  h.tables = {
    accounts: [
      {
        id: 'acc-admin',
        name: 'Agency HQ',
        owner_user_id: 'u-admin',
        created_at: '2026-01-01T00:00:00.000Z',
        default_currency: 'INR',
      },
      {
        id: 'acc-demo',
        name: 'Sugar & Crumb Cake Studio',
        owner_user_id: 'u-meera',
        created_at: '2026-02-01T00:00:00.000Z',
        default_currency: 'INR',
      },
      {
        id: 'acc-overdue',
        name: 'Overdue Co',
        owner_user_id: 'u-over',
        created_at: '2026-03-01T00:00:00.000Z',
        default_currency: 'INR',
      },
    ],
    profiles: [
      { user_id: 'u-admin', full_name: 'Agency Admin', email: ADMIN_EMAIL },
      {
        user_id: 'u-meera',
        full_name: 'Meera Kapoor',
        email: 'owner@sugarandcrumb.demo',
      },
    ],
    account_billing: [
      {
        account_id: 'acc-demo',
        plan: 'Growth',
        monthly_fee: 4999,
        currency: 'INR',
        status: 'active',
        period_end: future,
        grace_days: 3,
      },
      {
        account_id: 'acc-overdue',
        plan: 'Starter',
        monthly_fee: 1999,
        currency: 'INR',
        status: 'active',
        period_end: pastGrace,
        grace_days: 3,
      },
    ],
  };
  h.rpc = vi.fn(async (name: string) => {
    if (name !== 'agency_account_usage') return { data: [], error: null };
    return {
      data: [
        {
          account_id: 'acc-demo',
          members: 3,
          contacts: 24,
          conversations: 9,
          messages_30d: '412',
        },
        {
          account_id: 'acc-admin',
          members: 1,
          contacts: 0,
          conversations: 0,
          messages_30d: 0,
        },
      ],
      error: null,
    };
  });
}

beforeEach(() => {
  process.env.AGENCY_ADMIN_EMAILS = ADMIN_EMAIL;
  h.session = ADMIN_SESSION;
  seed();
});

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.AGENCY_ADMIN_EMAILS;
  else process.env.AGENCY_ADMIN_EMAILS = ORIGINAL_ENV;
});

describe('GET /api/agency/accounts', () => {
  it('rejects signed-out callers with 401', async () => {
    h.session = { ok: false };
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it('rejects client workspace owners with 403 and does not touch billing', async () => {
    h.session = CLIENT_SESSION;
    const res = await GET();
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toMatch(/agency/i);
    const overdue = h.tables.account_billing.find(
      (r) => r.account_id === 'acc-overdue',
    );
    expect(overdue?.status).toBe('active');
  });

  it('fails closed when AGENCY_ADMIN_EMAILS is unset, even for the old default address', async () => {
    delete process.env.AGENCY_ADMIN_EMAILS;
    const res = await GET();
    expect(res.status).toBe(403);
    expect(h.tables.account_billing.find((r) => r.account_id === 'acc-overdue')?.status).toBe(
      'active',
    );
  });

  it('lists every workspace with owner, billing state and usage for the agency admin', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.accounts)).toBe(true);
    expect(body.accounts).toHaveLength(3);
    expect(typeof body.generatedAt).toBe('string');

    const demo = body.accounts.find(
      (a: { id: string }) => a.id === 'acc-demo',
    );
    expect(demo).toMatchObject({
      id: 'acc-demo',
      name: 'Sugar & Crumb Cake Studio',
      owner: {
        userId: 'u-meera',
        name: 'Meera Kapoor',
        email: 'owner@sugarandcrumb.demo',
      },
      usage: { members: 3, contacts: 24, conversations: 9, messages30d: 412 },
    });
    expect(demo.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      plan: 'Growth',
      monthlyFee: 4999,
      currency: 'INR',
      graceDays: 3,
    });

    const admin = body.accounts.find(
      (a: { id: string }) => a.id === 'acc-admin',
    );
    expect(admin.billing).toMatchObject({
      status: 'active',
      storedStatus: 'active',
      blocked: false,
      plan: null,
      monthlyFee: 0,
      periodEnd: null,
    });
    expect(admin.owner?.name).toBe('Agency Admin');
    expect(admin.usage).toEqual({
      members: 1,
      contacts: 0,
      conversations: 0,
      messages30d: 0,
    });
  });

  it('sweeps past-grace workspaces to suspended/auto_overdue before listing', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    const overdue = body.accounts.find(
      (a: { id: string }) => a.id === 'acc-overdue',
    );
    expect(overdue.billing).toMatchObject({
      status: 'suspended',
      storedStatus: 'suspended',
      blocked: true,
      suspendedReason: 'auto_overdue',
      inGrace: false,
    });
    // Owner profile is missing for this workspace — null, not a crash.
    expect(overdue.owner).toEqual({
      userId: 'u-over',
      name: null,
      email: null,
    });

    const stored = h.tables.account_billing.find(
      (r) => r.account_id === 'acc-overdue',
    );
    expect(stored).toMatchObject({
      status: 'suspended',
      suspended_reason: 'auto_overdue',
    });
    expect(typeof stored?.suspended_at).toBe('string');
    // The in-good-standing workspace is untouched.
    expect(
      h.tables.account_billing.find((r) => r.account_id === 'acc-demo')
        ?.status,
    ).toBe('active');
  });

  it('still returns the list when the usage RPC fails', async () => {
    h.rpc = vi.fn(async () => ({
      data: null,
      error: { message: 'rpc unavailable' },
    }));
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    const demo = body.accounts.find(
      (a: { id: string }) => a.id === 'acc-demo',
    );
    expect(demo.usage).toEqual({
      members: 0,
      contacts: 0,
      conversations: 0,
      messages30d: 0,
    });
  });
});
