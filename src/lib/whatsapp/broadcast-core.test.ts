import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

const mocks = vi.hoisted(() => ({
  refreshSendingHealth: vi.fn(
    async (): Promise<{ allowed: boolean; code?: string; reason?: string }> => ({
      allowed: true,
    })
  ),
  sendTemplateMessage: vi.fn(),
  findOrCreateContact: vi.fn<
    (
      db: unknown,
      acct: string,
      user: string,
      input: { phone: string }
    ) => Promise<{ id: string; created: boolean }>
  >(async () => ({
    id: 'c1',
    created: false,
  })),
}));

// Contact resolution and token decryption are exercised elsewhere — stub
// them so these tests focus on the persistence boundary.
vi.mock('@/lib/whatsapp/encryption', () => ({
  decrypt: () => 'plain-access-token',
}));
vi.mock('@/lib/whatsapp/meta-api', () => ({
  sendTemplateMessage: mocks.sendTemplateMessage,
  getPhoneNumberHealth: vi.fn(),
}));
vi.mock('@/lib/whatsapp/send-health', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/whatsapp/send-health')>();
  return { ...actual, refreshSendingHealth: mocks.refreshSendingHealth };
});
vi.mock('@/lib/api/v1/contacts', () => ({
  findOrCreateContact: mocks.findOrCreateContact,
}));

import {
  createBroadcast,
  deliverBroadcast,
  finalizeBroadcastStatus,
  BroadcastError,
  type BroadcastPlan,
} from './broadcast-core';
import { CONSENT_REQUIRED_MESSAGE } from './consent';
import {
  QUALITY_RED_REASON,
  RATE_LIMIT_PAUSE_MS,
} from './send-health';

beforeEach(() => {
  mocks.refreshSendingHealth.mockResolvedValue({ allowed: true });
  mocks.sendTemplateMessage.mockReset();
  mocks.findOrCreateContact.mockImplementation(async () => ({
    id: 'c1',
    created: false,
  }));
});

// These assertions all fire in the pure validation prologue, before
// any Supabase call — a bare stub is enough.
const db = {} as SupabaseClient;

describe('createBroadcast validation', () => {
  it('rejects a missing template_name', async () => {
    await expect(
      createBroadcast(db, 'acc', 'user', {
        templateName: '',
        recipients: [{ to: '+14155550123' }],
      })
    ).rejects.toMatchObject({ code: 'bad_request', status: 400 });
  });

  it('rejects an empty recipient list', async () => {
    await expect(
      createBroadcast(db, 'acc', 'user', {
        templateName: 'promo',
        recipients: [],
      })
    ).rejects.toBeInstanceOf(BroadcastError);
  });

  it('rejects more than 1000 recipients', async () => {
    const recipients = Array.from({ length: 1001 }, () => ({
      to: '+14155550123',
    }));
    await expect(
      createBroadcast(db, 'acc', 'user', { templateName: 'promo', recipients })
    ).rejects.toMatchObject({ status: 400 });
  });
});

interface MockContactConsent {
  opt_in_status?: string;
  do_not_contact?: boolean;
}

interface CreateDbOptions {
  /** contactId → stored consent (defaults to c1 opted in). */
  contacts?: Record<string, MockContactConsent>;
}

// Build a Supabase-shaped mock that gets createBroadcast past its config +
// template lookups and into persistence. `rpcResult` is what the atomic
// create_broadcast_with_recipients RPC returns.
function makeDb(
  rpcResult: { data: unknown; error: unknown },
  opts: CreateDbOptions = {}
) {
  const calls = {
    rpc: [] as { name: string; args: unknown }[],
    // Incremented if the OLD non-atomic path (a direct broadcasts /
    // broadcast_recipients insert) is ever reached — it must not be.
    usedDirectInsert: 0,
  };
  const contacts: Record<string, MockContactConsent> = opts.contacts ?? {
    c1: { opt_in_status: 'opted_in', do_not_contact: false },
  };
  const database = {
    from(table: string) {
      if (table === 'whatsapp_config') {
        return {
          select: () => ({
            eq: () => ({
              single: () =>
                Promise.resolve({
                  data: {
                    phone_number_id: 'pn-1',
                    access_token: 'enc',
                    health_state: 'connected',
                    health_quality: 'GREEN',
                    health_checked_at: new Date().toISOString(),
                  },
                  error: null,
                }),
            }),
          }),
        };
      }
      if (table === 'contacts') {
        let wanted: string[] = [];
        const chain: Record<string, unknown> = {
          select: () => chain,
          eq: () => chain,
          in: (_col: string, ids: string[]) => {
            wanted = ids;
            return chain;
          },
          then: (
            resolve: (r: { data: unknown[]; error: null }) => unknown
          ) =>
            resolve({
              data: wanted
                .filter((id) => contacts[id] !== undefined)
                .map((id) => ({
                  id,
                  opt_in_status: 'unknown',
                  do_not_contact: false,
                  ...contacts[id],
                })),
              error: null,
            }),
        };
        return chain;
      }
      if (table === 'message_templates') {
        const chain: Record<string, unknown> = {
          select: () => chain,
          eq: () => chain,
          maybeSingle: () => Promise.resolve({ data: null, error: null }),
        };
        return chain;
      }
      if (table === 'broadcasts' || table === 'broadcast_recipients') {
        calls.usedDirectInsert++;
        return {
          insert: () => ({
            select: () => ({
              single: () =>
                Promise.resolve({ data: { id: 'orphan' }, error: null }),
            }),
          }),
        };
      }
      throw new Error(`unexpected table: ${table}`);
    },
    rpc(name: string, args: unknown) {
      calls.rpc.push({ name, args });
      return Promise.resolve(rpcResult);
    },
  } as unknown as SupabaseClient;
  return { db: database, calls };
}

describe('createBroadcast recipient validation (#586)', () => {
  it('counts a recipient without a leading + as rejected instead of sending it abroad', async () => {
    const { db } = makeDb({
      data: [{ broadcast_id: 'b-1', recipient_id: 'r-1', contact_id: 'c1' }],
      error: null,
    });

    const plan = await createBroadcast(db, 'acc', 'user', {
      templateName: 'promo',
      recipients: [
        { to: '4155551212' }, // US national → Meta would read +41 (Switzerland)
        { to: '14155550123' }, // country code but no + — indistinguishable
        { to: '+14155550123' },
      ],
    });

    expect(plan.rejected).toBe(2);
    expect(plan.planned).toEqual([
      {
        recipientRowId: 'r-1',
        contactId: 'c1',
        phone: '14155550123',
        params: [],
      },
    ]);
  });

  it('counts recipients that resolve to an already-listed contact as duplicates', async () => {
    const { db } = makeDb({
      data: [{ broadcast_id: 'b-1', recipient_id: 'r-1', contact_id: 'c1' }],
      error: null,
    });

    const plan = await createBroadcast(db, 'acc', 'user', {
      templateName: 'promo',
      recipients: [
        { to: '+14155550123', params: ['first'] },
        { to: '+1 415 555 0123', params: ['second'] },
        { to: 'invalid' },
      ],
    });

    expect(plan.rejected).toBe(1);
    expect(plan.duplicates).toBe(1);
    expect(plan.planned).toEqual([
      {
        recipientRowId: 'r-1',
        contactId: 'c1',
        phone: '14155550123',
        params: ['first'],
      },
    ]);
  });

  it('fails the whole request when no recipient carries a country code', async () => {
    const { db, calls } = makeDb({ data: [], error: null });
    await expect(
      createBroadcast(db, 'acc', 'user', {
        templateName: 'promo',
        recipients: [{ to: '4155551212' }],
      })
    ).rejects.toMatchObject({ code: 'bad_request', status: 400 });
    expect(calls.rpc).toHaveLength(0);
  });
});

describe('createBroadcast atomicity (#370)', () => {
  it('creates parent + recipients through the atomic RPC, never a bare parent insert', async () => {
    const { db, calls } = makeDb({
      data: [{ broadcast_id: 'b-1', recipient_id: 'r-1', contact_id: 'c1' }],
      error: null,
    });

    const plan = await createBroadcast(db, 'acc', 'user', {
      templateName: 'promo',
      recipients: [{ to: '+14155550123' }],
    });

    expect(calls.rpc).toHaveLength(1);
    expect(calls.rpc[0].name).toBe('create_broadcast_with_recipients');
    expect(calls.usedDirectInsert).toBe(0);
    expect(plan.broadcastId).toBe('b-1');
    expect(plan.planned).toEqual([
      {
        recipientRowId: 'r-1',
        contactId: 'c1',
        phone: '14155550123',
        params: [],
      },
    ]);
  });

  it('sends one params array per contact, even for a single-variable template', async () => {
    const { db, calls } = makeDb({
      data: [{ broadcast_id: 'b-1', recipient_id: 'r-1', contact_id: 'c1' }],
      error: null,
    });

    await createBroadcast(db, 'acc', 'user', {
      templateName: 'promo',
      recipients: [{ to: '+14155550123', params: ['Ann'] }],
    });

    const args = calls.rpc[0].args as {
      p_contact_ids: string[];
      p_template_params: unknown;
    };
    expect(args.p_contact_ids).toEqual(['c1']);
    expect(args.p_template_params).toEqual([['Ann']]);
  });

  it('throws and leaves no orphaned parent when the atomic create fails', async () => {
    const { db, calls } = makeDb({
      data: null,
      error: { message: 'recipient insert failed' },
    });

    await expect(
      createBroadcast(db, 'acc', 'user', {
        templateName: 'promo',
        recipients: [{ to: '+14155550123' }],
      })
    ).rejects.toBeInstanceOf(BroadcastError);

    // The RPC was the only persistence attempt; because it runs both
    // inserts in a single transaction, its failure rolls the parent back —
    // there is no separate parent insert that could survive as an orphan.
    expect(calls.rpc).toHaveLength(1);
    expect(calls.usedDirectInsert).toBe(0);
  });
});

describe('createBroadcast consent + health gates', () => {
  function twoContacts() {
    mocks.findOrCreateContact.mockImplementation(
      async (_db, _acct, _user, input) => ({
        id: input.phone.includes('0101') ? 'c1' : 'c2',
        created: false,
      })
    );
  }

  it('keeps only opted-in recipients and reports skipped_no_consent', async () => {
    twoContacts();
    const { db, calls } = makeDb(
      { data: [{ broadcast_id: 'b-1', recipient_id: 'r-1', contact_id: 'c1' }], error: null },
      {
        contacts: {
          c1: { opt_in_status: 'opted_in', do_not_contact: false },
          c2: { opt_in_status: 'unknown', do_not_contact: false },
        },
      }
    );

    const plan = await createBroadcast(db, 'acc', 'user', {
      templateName: 'promo',
      recipients: [
        { to: '+14155550101', params: ['Ann'] },
        { to: '+14155550102', params: ['Bob'] },
      ],
    });

    expect(plan.skippedNoConsent).toBe(1);
    expect(plan.planned).toHaveLength(1);
    expect(plan.planned[0].contactId).toBe('c1');
    const args = calls.rpc[0].args as {
      p_total_recipients: number;
      p_contact_ids: string[];
      p_template_params: unknown;
    };
    expect(args.p_total_recipients).toBe(1);
    expect(args.p_contact_ids).toEqual(['c1']);
    expect(args.p_template_params).toEqual([['Ann']]);
  });

  it('rejects the whole broadcast with consent_required when nobody opted in', async () => {
    const { db, calls } = makeDb(
      { data: [], error: null },
      { contacts: { c1: { opt_in_status: 'unknown', do_not_contact: false } } }
    );

    await expect(
      createBroadcast(db, 'acc', 'user', {
        templateName: 'promo',
        recipients: [{ to: '+14155550123' }],
      })
    ).rejects.toMatchObject({
      code: 'consent_required',
      status: 400,
      message: CONSENT_REQUIRED_MESSAGE,
    });
    expect(calls.rpc).toHaveLength(0);
  });

  it('treats do_not_contact as not consented even when opted_in', async () => {
    const { db, calls } = makeDb(
      { data: [], error: null },
      { contacts: { c1: { opt_in_status: 'opted_in', do_not_contact: true } } }
    );

    await expect(
      createBroadcast(db, 'acc', 'user', {
        templateName: 'promo',
        recipients: [{ to: '+14155550123' }],
      })
    ).rejects.toMatchObject({ code: 'consent_required', status: 400 });
    expect(calls.rpc).toHaveLength(0);
  });

  it('blocks the whole broadcast with sending_paused when health preflight fails', async () => {
    mocks.refreshSendingHealth.mockResolvedValueOnce({
      allowed: false,
      code: 'sending_paused',
      reason: QUALITY_RED_REASON,
    });
    const { db, calls } = makeDb({ data: [], error: null });

    await expect(
      createBroadcast(db, 'acc', 'user', {
        templateName: 'promo',
        recipients: [{ to: '+14155550123' }],
      })
    ).rejects.toMatchObject({
      code: 'sending_paused',
      status: 423,
      message: QUALITY_RED_REASON,
    });
    expect(calls.rpc).toHaveLength(0);
    expect(mocks.refreshSendingHealth).toHaveBeenCalled();
  });
});

// ============================================================
// Terminal status (#472). Derived from the recipient rows, not from a
// counter local to one delivery pass — a resume only sends the
// leftovers, so "nothing sent this pass" must not condemn a campaign
// that already delivered hundreds.
// ============================================================

function statusDb(
  counts: Record<string, number>,
  total: number,
  writes: { update?: Record<string, unknown> },
) {
  return {
    from(table: string) {
      let status: string | null = null;
      const b: Record<string, unknown> = {
        select: () => b,
        eq: (col: string, val: unknown) => {
          if (col === 'status') status = val as string;
          return b;
        },
        update: (row: Record<string, unknown>) => {
          if (table === 'broadcasts') writes.update = row;
          return b;
        },
        then: (resolve: (r: { count: number; error: null }) => unknown) =>
          resolve({
            count: status === null ? total : (counts[status] ?? 0),
            error: null,
          }),
      };
      return b;
    },
  } as unknown as SupabaseClient;
}

describe('finalizeBroadcastStatus', () => {
  it('leaves a capped pass in "sending" while recipients are still pending', async () => {
    const writes: { update?: Record<string, unknown> } = {};
    await finalizeBroadcastStatus(statusDb({ pending: 25 }, 1025, writes), 'b-1');
    // No write at all — the UI keeps offering Resume.
    expect(writes.update).toBeUndefined();
  });

  it('marks a fully-failed broadcast failed', async () => {
    const writes: { update?: Record<string, unknown> } = {};
    await finalizeBroadcastStatus(
      statusDb({ pending: 0, failed: 10 }, 10, writes),
      'b-1',
    );
    expect(writes.update?.status).toBe('failed');
  });

  it('marks a partially-failed broadcast sent', async () => {
    const writes: { update?: Record<string, unknown> } = {};
    await finalizeBroadcastStatus(
      statusDb({ pending: 0, failed: 3 }, 10, writes),
      'b-1',
    );
    // 7 people got the message; failed_count carries the other 3.
    expect(writes.update?.status).toBe('sent');
  });

  it('does not condemn a campaign whose resume pass sent nothing new', async () => {
    const writes: { update?: Record<string, unknown> } = {};
    // 800 delivered on the original pass, the 200-recipient resume all
    // failed. Pre-fix this wrote 'failed' off a pass-local counter.
    await finalizeBroadcastStatus(
      statusDb({ pending: 0, failed: 200 }, 1000, writes),
      'b-1',
    );
    expect(writes.update?.status).toBe('sent');
  });
});

// ============================================================
// deliverBroadcast — consent recheck, health preflight, breaker.
// ============================================================

interface DeliveryFixture {
  contacts?: Record<
    string,
    { opt_in_status?: string; do_not_contact?: boolean } | null
  >;
  recipientCounts?: Record<string, number>;
  config?: Record<string, unknown> | null;
}

function deliveryDb(fx: DeliveryFixture = {}) {
  const writes = {
    recipientUpdates: [] as Array<{
      id: string;
      row: Record<string, unknown>;
    }>,
    healthUpdates: [] as Record<string, unknown>[],
    broadcastUpdates: [] as Record<string, unknown>[],
  };
  const contacts = fx.contacts ?? {};
  const config =
    fx.config === undefined
      ? {
          phone_number_id: 'pn-1',
          health_state: 'connected',
          health_quality: 'GREEN',
          health_checked_at: new Date().toISOString(),
        }
      : fx.config;
  const database = {
    from(table: string) {
      if (table === 'whatsapp_config') {
        const chain: Record<string, unknown> = {
          select: () => chain,
          eq: () => chain,
          maybeSingle: async () => ({ data: config, error: null }),
          update: (row: Record<string, unknown>) => {
            writes.healthUpdates.push(row);
            return { eq: async () => ({ error: null }) };
          },
        };
        return chain;
      }
      if (table === 'contacts') {
        let id: string | null = null;
        const b: Record<string, unknown> = {
          select: () => b,
          eq: (col: string, val: unknown) => {
            if (col === 'id') id = val as string;
            return b;
          },
          maybeSingle: async () => {
            const c = id ? contacts[id] : undefined;
            return { data: c ? { id, ...c } : null, error: null };
          },
        };
        return b;
      }
      if (table === 'broadcast_recipients') {
        let updated: { id: string } | null = null;
        let statusFilter: string | null = null;
        const b: Record<string, unknown> = {
          select: () => b,
          eq: (col: string, val: unknown) => {
            if (col === 'status') statusFilter = val as string;
            return b;
          },
          update: (row: Record<string, unknown>) => {
            const u = {
              eq: async (col: string, val: unknown) => {
                if (col === 'id') {
                  updated = { id: val as string };
                  writes.recipientUpdates.push({
                    id: updated.id,
                    row,
                  });
                }
                return { error: null };
              },
            };
            return u;
          },
          then: (resolve: (r: { count: number; error: null }) => unknown) => {
            const counts = fx.recipientCounts ?? {};
            const total = Object.values(counts).reduce((a, n) => a + n, 0);
            const count =
              statusFilter === null
                ? total
                : (counts[statusFilter] ?? 0);
            return resolve({ count, error: null });
          },
        };
        return b;
      }
      if (table === 'broadcasts') {
        return {
          update: (row: Record<string, unknown>) => {
            writes.broadcastUpdates.push(row);
            return { eq: async () => ({ error: null }) };
          },
        };
      }
      throw new Error(`unexpected table: ${table}`);
    },
  } as unknown as SupabaseClient;
  return { db: database, writes };
}

function makePlan(
  recipientIds: Array<{ row: string; contact: string; phone?: string }>,
  overrides: Partial<BroadcastPlan> = {}
): BroadcastPlan {
  return {
    broadcastId: 'bc-1',
    accountId: 'acc',
    templateName: 'promo',
    templateLanguage: 'en_US',
    phoneNumberId: 'pn-1',
    accessToken: 'plain-access-token',
    templateRow: null,
    planned: recipientIds.map((r) => ({
      recipientRowId: r.row,
      contactId: r.contact,
      phone: r.phone ?? '14155550123',
      params: [],
    })),
    rejected: 0,
    ...overrides,
  };
}

function allOptedIn(...ids: string[]) {
  return Object.fromEntries(
    ids.map((id) => [
      id,
      { opt_in_status: 'opted_in', do_not_contact: false },
    ])
  );
}

const NOW = new Date('2026-12-25T12:00:00.000Z');

describe('deliverBroadcast', () => {
  it('sends templates to opted-in contacts and finalizes the broadcast', async () => {
    mocks.sendTemplateMessage.mockResolvedValue({ messageId: 'wamid.1' });
    const { db, writes } = deliveryDb({
      contacts: allOptedIn('c1', 'c2'),
      recipientCounts: { sent: 2 },
    });
    const plan = makePlan([
      { row: 'r1', contact: 'c1' },
      { row: 'r2', contact: 'c2' },
    ]);

    await deliverBroadcast(db, plan, { now: NOW, paceMs: 0 });

    expect(mocks.sendTemplateMessage).toHaveBeenCalledTimes(2);
    expect(writes.recipientUpdates.map((u) => u.id)).toEqual(['r1', 'r2']);
    expect(writes.recipientUpdates[0].row).toMatchObject({
      status: 'sent',
      whatsapp_message_id: 'wamid.1',
    });
    expect(writes.broadcastUpdates[0].status).toBe('sent');
    expect(writes.healthUpdates).toHaveLength(0);
  });

  it('skips a contact who opted out before delivery without calling Meta', async () => {
    mocks.sendTemplateMessage.mockResolvedValue({ messageId: 'wamid.1' });
    const { db, writes } = deliveryDb({
      contacts: {
        c1: { opt_in_status: 'opted_in', do_not_contact: false },
        c2: { opt_in_status: 'opted_out', do_not_contact: true },
      },
      recipientCounts: { sent: 1, failed: 1 },
    });
    const plan = makePlan([
      { row: 'r1', contact: 'c1' },
      { row: 'r2', contact: 'c2' },
    ]);

    await deliverBroadcast(db, plan, { now: NOW, paceMs: 0 });

    expect(mocks.sendTemplateMessage).toHaveBeenCalledTimes(1);
    expect(writes.recipientUpdates).toHaveLength(2);
    expect(writes.recipientUpdates[1]).toMatchObject({
      id: 'r2',
      row: { status: 'failed', error_message: CONSENT_REQUIRED_MESSAGE },
    });
    expect(writes.healthUpdates).toHaveLength(0);
  });

  it('treats a missing contact at delivery time as not consented', async () => {
    mocks.sendTemplateMessage.mockResolvedValue({ messageId: 'wamid.1' });
    const { db, writes } = deliveryDb({
      contacts: { c1: { opt_in_status: 'opted_in', do_not_contact: false } },
      recipientCounts: { failed: 1 },
    });
    const plan = makePlan([{ row: 'r1', contact: 'gone' }]);

    await deliverBroadcast(db, plan, { now: NOW, paceMs: 0 });

    expect(mocks.sendTemplateMessage).not.toHaveBeenCalled();
    expect(writes.recipientUpdates[0].row).toMatchObject({
      status: 'failed',
      error_message: CONSENT_REQUIRED_MESSAGE,
    });
  });

  it('preflights health and leaves recipients pending when sending is paused', async () => {
    mocks.refreshSendingHealth.mockResolvedValueOnce({
      allowed: false,
      code: 'sending_paused',
      reason: QUALITY_RED_REASON,
    });
    const { db, writes } = deliveryDb({
      contacts: allOptedIn('c1', 'c2'),
      recipientCounts: { pending: 2 },
    });
    const plan = makePlan([
      { row: 'r1', contact: 'c1' },
      { row: 'r2', contact: 'c2' },
    ]);

    await deliverBroadcast(db, plan, { now: NOW, paceMs: 0 });

    expect(mocks.sendTemplateMessage).not.toHaveBeenCalled();
    expect(writes.recipientUpdates).toHaveLength(0);
    // Pending recipients keep the campaign in 'sending' for Resume.
    expect(writes.broadcastUpdates).toHaveLength(0);
  });

  it('pauses on the first rate-limit error and leaves later recipients pending', async () => {
    mocks.sendTemplateMessage.mockRejectedValue(
      new Error('(#80007) Rate limit hit')
    );
    const { db, writes } = deliveryDb({
      contacts: allOptedIn('c1', 'c2', 'c3'),
      recipientCounts: { pending: 2, failed: 1 },
    });
    const plan = makePlan([
      { row: 'r1', contact: 'c1' },
      { row: 'r2', contact: 'c2' },
      { row: 'r3', contact: 'c3' },
    ]);

    await deliverBroadcast(db, plan, { now: NOW, paceMs: 0 });

    expect(mocks.sendTemplateMessage).toHaveBeenCalledTimes(1);
    expect(writes.recipientUpdates).toHaveLength(1);
    expect(writes.recipientUpdates[0]).toMatchObject({
      id: 'r1',
      row: { status: 'failed' },
    });
    expect(writes.healthUpdates).toHaveLength(1);
    expect(writes.healthUpdates[0]).toMatchObject({
      sending_pause_code: 'rate_limit',
      sending_paused_at: NOW.toISOString(),
      sending_paused_until: new Date(
        NOW.getTime() + RATE_LIMIT_PAUSE_MS
      ).toISOString(),
    });
    expect(writes.healthUpdates[0].sending_pause_reason).toContain(
      'Rate limit'
    );
    expect(writes.broadcastUpdates).toHaveLength(0);
  });

  it('trips after five consecutive failures and pauses with failure_streak', async () => {
    mocks.sendTemplateMessage.mockRejectedValue(new Error('Invalid parameter'));
    const contacts = allOptedIn('c1', 'c2', 'c3', 'c4', 'c5', 'c6');
    const { db, writes } = deliveryDb({
      contacts,
      recipientCounts: { pending: 1, failed: 5 },
    });
    const plan = makePlan(
      ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((c, i) => ({
        row: `r${i + 1}`,
        contact: c,
      }))
    );

    await deliverBroadcast(db, plan, { now: NOW, paceMs: 0 });

    expect(mocks.sendTemplateMessage).toHaveBeenCalledTimes(5);
    expect(writes.recipientUpdates.map((u) => u.id)).toEqual([
      'r1',
      'r2',
      'r3',
      'r4',
      'r5',
    ]);
    expect(writes.healthUpdates).toHaveLength(1);
    expect(writes.healthUpdates[0]).toMatchObject({
      sending_pause_code: 'failure_streak',
      sending_paused_at: NOW.toISOString(),
    });
    expect(writes.healthUpdates[0].sending_pause_reason).toContain(
      'Several messages in a row failed'
    );
    expect(writes.broadcastUpdates).toHaveLength(0);
  });
});
