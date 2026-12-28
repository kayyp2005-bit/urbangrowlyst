import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  session: { ok: false } as
    | { ok: true; user: { id: string; email: string } }
    | { ok: false },
}));

vi.mock('@/lib/auth/session-user', () => ({
  getSessionUser: async () => h.session,
}));

import { GET } from './route';

const ORIGINAL_ENV = process.env.AGENCY_ADMIN_EMAILS;

beforeEach(() => {
  process.env.AGENCY_ADMIN_EMAILS = 'admin@urbangrowlyst.local';
});

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.AGENCY_ADMIN_EMAILS;
  else process.env.AGENCY_ADMIN_EMAILS = ORIGINAL_ENV;
});

describe('GET /api/agency/me', () => {
  it('returns 200 with isAgencyAdmin:false for signed-out callers', async () => {
    h.session = { ok: false };
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ isAgencyAdmin: false });
  });

  it('returns true for an allowlisted agency admin', async () => {
    h.session = { ok: true, user: { id: 'u-1', email: 'admin@urbangrowlyst.local' } };
    const res = await GET();
    expect(await res.json()).toEqual({ isAgencyAdmin: true });
  });

  it('returns false for a client workspace owner', async () => {
    h.session = {
      ok: true,
      user: { id: 'u-2', email: 'owner@sugarandcrumb.demo' },
    };
    const res = await GET();
    expect(await res.json()).toEqual({ isAgencyAdmin: false });
  });

  it('fails closed when AGENCY_ADMIN_EMAILS is unset', async () => {
    delete process.env.AGENCY_ADMIN_EMAILS;
    h.session = { ok: true, user: { id: 'u-1', email: 'admin@urbangrowlyst.local' } };
    expect(await (await GET()).json()).toEqual({ isAgencyAdmin: false });
  });

  it('honours AGENCY_ADMIN_EMAILS case-insensitively', async () => {
    process.env.AGENCY_ADMIN_EMAILS = 'Boss@Agency.com, ops@agency.com';
    h.session = { ok: true, user: { id: 'u-3', email: 'OPS@agency.com' } };
    expect(await (await GET()).json()).toEqual({ isAgencyAdmin: true });

    h.session = { ok: true, user: { id: 'u-1', email: 'admin@urbangrowlyst.local' } };
    expect(await (await GET()).json()).toEqual({ isAgencyAdmin: false });
  });
});
