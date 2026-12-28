import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeTables } from '@/lib/flows/fake-db.test-helper';

type UpdateResult = {
  data: { user: { id: string; email?: string | null } } | null;
  error: { message: string } | null;
};

const h = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  session: { ok: false } as
    | { ok: true; user: { id: string; email: string } }
    | { ok: false },
  updateUserById: vi.fn<
    (id: string, attrs: { password: string }) => Promise<UpdateResult>
  >(async (id) => ({
    data: { user: { id, email: 'owner@sugarandcrumb.demo' } },
    error: null,
  })),
}));

vi.mock('@/lib/flows/admin-client', async () => {
  const { createFakeDb } = await import('@/lib/flows/fake-db.test-helper');
  return {
    supabaseAdmin: () => ({
      ...createFakeDb(h.tables as FakeTables),
      auth: { admin: { updateUserById: h.updateUserById } },
    }),
  };
});

vi.mock('@/lib/auth/session-user', () => ({
  getSessionUser: async () => h.session,
}));

import { __resetRateLimitForTests } from '@/lib/rate-limit';

import { POST } from './route';

const DEMO_ID = 'b1a9e636-660d-4119-9bd2-bf7a729d7431';
const ORPHAN_ID = '22222222-3333-4444-8555-666666666666';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const OWNER_ID = '2edbf94d-b4f4-45f4-9758-abf8750d44a1';

const ADMIN_SESSION = {
  ok: true as const,
  user: { id: 'admin-1', email: 'admin@urbangrowlyst.local' },
};
const CLIENT_SESSION = {
  ok: true as const,
  user: { id: OWNER_ID, email: 'owner@sugarandcrumb.demo' },
};

const ORIGINAL_ENV = process.env.AGENCY_ADMIN_EMAILS;

function seed() {
  h.tables = {
    accounts: [
      { id: DEMO_ID, name: 'Sugar & Crumb Cake Studio', owner_user_id: OWNER_ID },
      { id: ORPHAN_ID, name: 'Orphan Co', owner_user_id: null },
    ],
  };
}

function post(id: string) {
  return POST(
    new Request(`http://t/api/agency/accounts/${id}/reset-password`, {
      method: 'POST',
    }),
    { params: Promise.resolve({ id }) },
  );
}

beforeEach(() => {
  __resetRateLimitForTests();
  process.env.AGENCY_ADMIN_EMAILS = 'admin@urbangrowlyst.local';
  h.session = ADMIN_SESSION;
  seed();
  h.updateUserById.mockReset();
  h.updateUserById.mockImplementation(async (id) => ({
    data: { user: { id, email: 'owner@sugarandcrumb.demo' } },
    error: null,
  }));
});

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.AGENCY_ADMIN_EMAILS;
  else process.env.AGENCY_ADMIN_EMAILS = ORIGINAL_ENV;
});

describe('POST /api/agency/accounts/[id]/reset-password', () => {
  it('rejects signed-out callers (401) and client owners (403) without resetting', async () => {
    h.session = { ok: false };
    expect((await post(DEMO_ID)).status).toBe(401);

    h.session = CLIENT_SESSION;
    expect((await post(DEMO_ID)).status).toBe(403);
    expect(h.updateUserById).not.toHaveBeenCalled();
  });

  it('returns 404 for malformed or unknown workspace ids', async () => {
    expect((await post('nope')).status).toBe(404);
    expect((await post(UNKNOWN_ID)).status).toBe(404);
    expect(h.updateUserById).not.toHaveBeenCalled();
  });

  it('returns 400 when the workspace has no owner on record', async () => {
    const res = await post(ORPHAN_ID);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/owner/i);
    expect(h.updateUserById).not.toHaveBeenCalled();
  });

  it('sets a fresh temporary password on the owner and returns it once', async () => {
    const res = await post(DEMO_ID);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.email).toBe('owner@sugarandcrumb.demo');
    expect(typeof body.password).toBe('string');
    expect(body.password).toMatch(/^Ug![A-Za-z0-9_-]{12}9$/);
    expect(h.updateUserById).toHaveBeenCalledTimes(1);
    expect(h.updateUserById).toHaveBeenCalledWith(OWNER_ID, {
      password: body.password,
    });

    const second = await (await post(DEMO_ID)).json();
    expect(second.password).not.toBe(body.password);
  });

  it('returns 500 when the auth update fails', async () => {
    h.updateUserById.mockImplementation(async () => ({
      data: null,
      error: { message: 'auth unavailable' },
    }));
    const res = await post(DEMO_ID);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: 'Failed to reset the owner password',
    });
  });
});
