import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getContactById: vi.fn(),
  updates: [] as Array<{
    patch: Record<string, unknown>;
    eqs: Array<[string, unknown]>;
  }>,
}));

vi.mock('@/lib/auth/api-context', () => ({
  requireApiKey: vi.fn(async () => ({
    supabase: {
      from: () => ({
        update: (patch: Record<string, unknown>) => {
          const eqs: Array<[string, unknown]> = [];
          const entry = { patch, eqs };
          const builder = {
            eq(col: string, val: unknown) {
              eqs.push([col, val]);
              if (eqs.length >= 2) {
                mocks.updates.push(entry);
                return Promise.resolve({ error: null });
              }
              return builder;
            },
          };
          return builder;
        },
      }),
    },
    accountId: 'account-1',
  })),
}));

vi.mock('@/lib/api/v1/contacts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/v1/contacts')>()),
  getContactById: mocks.getContactById,
  resolveAuditUserId: vi.fn(async () => 'owner-1'),
  setContactTags: vi.fn(),
}));

import { PATCH } from './route';

const baseContact = {
  id: 'c1',
  phone: '+14155550123',
  name: 'Jane',
  email: null,
  company: null,
  avatar_url: null,
  tags: [],
  referral_source: null,
  referral_received_at: null,
  opt_in_status: 'unknown' as 'unknown' | 'opted_in' | 'opted_out',
  do_not_contact: false,
  opt_in_at: null as string | null,
  opt_out_at: null as string | null,
  created_at: 'a',
  updated_at: 'b',
};

function patchRequest(body: unknown) {
  return new Request('https://x.test/api/v1/contacts/c1', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

function callPatch(body: unknown) {
  return PATCH(patchRequest(body), {
    params: Promise.resolve({ id: 'c1' }),
  });
}

beforeEach(() => {
  mocks.getContactById.mockReset();
  mocks.updates.length = 0;
  mocks.getContactById.mockResolvedValue(baseContact);
});

describe('PATCH /api/v1/contacts/[id] consent', () => {
  it('rejects an invalid opt_in_status with 400 without writing', async () => {
    const res = await callPatch({ opt_in_status: 'yes' });

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe('bad_request');
    expect(mocks.updates).toHaveLength(0);
  });

  it('opting out forces do_not_contact true, stamps opt_out_at, and scopes to account', async () => {
    const res = await callPatch({ opt_in_status: 'opted_out' });

    expect(res.status).toBe(200);
    expect(mocks.updates).toHaveLength(1);
    expect(mocks.updates[0].patch).toMatchObject({
      opt_in_status: 'opted_out',
      do_not_contact: true,
      opt_out_at: expect.any(String),
      updated_at: expect.any(String),
    });
    expect(mocks.updates[0].eqs).toEqual([
      ['id', 'c1'],
      ['account_id', 'account-1'],
    ]);
  });

  it('opting in clears the opt-out and stamps opt_in_at', async () => {
    mocks.getContactById.mockResolvedValue({
      ...baseContact,
      opt_in_status: 'opted_out',
      do_not_contact: true,
      opt_out_at: '2026-01-01T00:00:00.000Z',
    });

    const res = await callPatch({ opt_in_status: 'opted_in' });

    expect(res.status).toBe(200);
    expect(mocks.updates[0].patch).toMatchObject({
      opt_in_status: 'opted_in',
      do_not_contact: false,
      opt_in_at: expect.any(String),
      opt_out_at: null,
    });
  });

  it('refuses to clear do_not_contact while the contact is opted out', async () => {
    mocks.getContactById.mockResolvedValue({
      ...baseContact,
      opt_in_status: 'opted_out',
      do_not_contact: true,
    });

    const res = await callPatch({ do_not_contact: false });

    expect(res.status).toBe(400);
    expect(mocks.updates).toHaveLength(0);
  });

  it('leaves consent fields untouched for a name-only patch', async () => {
    const res = await callPatch({ name: 'Janet' });

    expect(res.status).toBe(200);
    expect(mocks.updates[0].patch).toMatchObject({ name: 'Janet' });
    expect(mocks.updates[0].patch).not.toHaveProperty('opt_in_status');
    expect(mocks.updates[0].patch).not.toHaveProperty('do_not_contact');
  });
});
