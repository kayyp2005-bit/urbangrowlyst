import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeTables } from '@/lib/flows/fake-db.test-helper';

const h = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  failingTables: new Set<string>(),
  session: { ok: false } as
    | { ok: true; user: { id: string; email: string } }
    | { ok: false },
  rpc: vi.fn<(name: string, args: unknown) => Promise<{ data: unknown; error: unknown }>>(
    async () => ({ data: [], error: null }),
  ),
  createUser: vi.fn<
    (attrs: {
      email: string;
      password: string;
      email_confirm?: boolean;
      user_metadata?: Record<string, unknown>;
    }) => Promise<{
      data: { user: { id: string; email?: string | null } } | null;
      error: { message: string; code?: string; status?: number } | null;
    }>
  >(),
  deleteUser: vi.fn<(id: string) => Promise<{ data: unknown; error: null }>>(),
}));

vi.mock('@/lib/flows/admin-client', async () => {
  const { createFakeDb } = await import('@/lib/flows/fake-db.test-helper');
  return {
    supabaseAdmin: () => ({
      ...createFakeDb(h.tables as FakeTables, h.failingTables),
      rpc: (name: string, args: unknown) => h.rpc(name, args),
      auth: { admin: { createUser: h.createUser, deleteUser: h.deleteUser } },
    }),
  };
});

vi.mock('@/lib/auth/session-user', () => ({
  getSessionUser: async () => h.session,
}));

import { __resetRateLimitForTests } from '@/lib/rate-limit';

import { GET, POST } from './route';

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
  __resetRateLimitForTests();
  process.env.AGENCY_ADMIN_EMAILS = ADMIN_EMAIL;
  h.session = ADMIN_SESSION;
  h.failingTables = new Set();
  seed();

  // Default auth mock mirrors the on_auth_user_created trigger: it inserts
  // the account + owner profile for the freshly created user.
  h.createUser.mockReset();
  h.deleteUser.mockReset();
  h.deleteUser.mockResolvedValue({ data: {}, error: null });
  h.createUser.mockImplementation(async (attrs) => {
    const id = 'user-new';
    const fullName = (attrs.user_metadata?.full_name as string | undefined) ?? '';
    h.tables.accounts.push({
      id: 'acc-new',
      name: fullName,
      owner_user_id: id,
      created_at: '2026-12-31T00:00:00.000Z',
      default_currency: 'INR',
    });
    h.tables.profiles.push({
      user_id: id,
      full_name: fullName,
      email: attrs.email,
      account_id: 'acc-new',
      account_role: 'owner',
    });
    return { data: { user: { id, email: attrs.email } }, error: null };
  });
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

describe('POST /api/agency/accounts', () => {
  const validBody = {
    workspaceName: '  Sugar & Crumb  ',
    ownerName: 'Meera Kapoor',
    ownerEmail: 'Owner@Example.COM',
  };

  function post(body: unknown) {
    return POST(
      new Request('http://t/api/agency/accounts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    );
  }

  it('rejects signed-out callers, client owners, and an unset allowlist', async () => {
    h.session = { ok: false };
    expect((await post(validBody)).status).toBe(401);

    h.session = CLIENT_SESSION;
    expect((await post(validBody)).status).toBe(403);

    h.session = ADMIN_SESSION;
    delete process.env.AGENCY_ADMIN_EMAILS;
    expect((await post(validBody)).status).toBe(403);

    expect(h.createUser).not.toHaveBeenCalled();
  });

  it('rejects malformed or invalid bodies before creating an auth user', async () => {
    const badJson = await POST(
      new Request('http://t/api/agency/accounts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{not json',
      }),
    );
    expect(badJson.status).toBe(400);

    for (const body of [
      null,
      {},
      { ...validBody, ownerEmail: 'nope' },
      { ...validBody, workspaceName: '   ' },
    ]) {
      const res = await post(body);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBeTruthy();
    }
    expect(h.createUser).not.toHaveBeenCalled();
    expect(h.tables.accounts).toHaveLength(3);
  });

  it('returns 409 for a duplicate email and adds no workspace rows', async () => {
    h.createUser.mockResolvedValueOnce({
      data: null,
      error: {
        code: 'email_exists',
        message: 'A user with this email address has already been registered',
      },
    });
    const res = await post(validBody);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: 'A login with this email already exists',
    });
    expect(h.tables.accounts).toHaveLength(3);
    expect(h.tables.profiles).toHaveLength(2);
  });

  it('creates the auth user, renames the triggered account, and returns the password once', async () => {
    const res = await post(validBody);
    expect(res.status).toBe(201);
    const body = await res.json();

    expect(h.createUser).toHaveBeenCalledTimes(1);
    const attrs = h.createUser.mock.calls[0][0];
    expect(attrs.email).toBe('owner@example.com');
    expect(attrs.email_confirm).toBe(true);
    expect(attrs.user_metadata).toEqual({ full_name: 'Meera Kapoor' });
    expect(attrs.password).toMatch(/^Ug![A-Za-z0-9_-]{12}9$/);

    expect(body).toEqual({
      account: { id: 'acc-new', name: 'Sugar & Crumb' },
      owner: { name: 'Meera Kapoor', email: 'owner@example.com' },
      password: attrs.password,
    });
    expect(
      h.tables.accounts.find((row) => row.id === 'acc-new')?.name,
    ).toBe('Sugar & Crumb');
    expect(h.deleteUser).not.toHaveBeenCalled();
  });

  it('removes the auth user when the trigger did not create a profile/account', async () => {
    h.createUser.mockImplementationOnce(async (attrs) => ({
      data: { user: { id: 'user-orphan', email: attrs.email } },
      error: null,
    }));
    const res = await post(validBody);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: 'Failed to create the client workspace',
    });
    expect(h.deleteUser).toHaveBeenCalledWith('user-orphan');
  });

  it('cleans up and returns 500 when the workspace rename fails', async () => {
    h.createUser.mockImplementationOnce(async (attrs) => {
      h.tables.accounts.push({
        id: 'acc-new',
        name: 'Meera Kapoor',
        owner_user_id: 'user-new',
      });
      h.tables.profiles.push({
        user_id: 'user-new',
        full_name: 'Meera Kapoor',
        email: attrs.email,
        account_id: 'acc-new',
        account_role: 'owner',
      });
      h.failingTables.add('accounts');
      return { data: { user: { id: 'user-new', email: attrs.email } }, error: null };
    });
    const res = await post(validBody);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: 'Failed to create the client workspace',
    });
    expect(h.deleteUser).toHaveBeenCalledWith('user-new');
  });
});
