import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  BROADCAST_REPLY_WINDOW_MS,
  applyBroadcastRecipientStatus,
  flagBroadcastReply,
  isReplyAttributable,
} from './broadcast-recipient-webhook';

interface FakeRow {
  id: string;
  status: string;
  sent_at: string | null;
  whatsapp_message_id?: string;
  broadcast_id?: string;
  account_id?: string;
  contact_id?: string;
}

function makeDb(rows: FakeRow[], options: { failUpdate?: boolean } = {}) {
  const updates: { filters: Record<string, unknown>; allowed: string[]; patch: Record<string, unknown> }[] = [];
  const latestQuery: Record<string, unknown> = {};
  const selectQueries: { columns: string; filters: Record<string, unknown>; allowed: string[] }[] = [];

  const db = {
    from(table: string) {
      expect(table).toBe('broadcast_recipients');
      return {
        select: (columns: string) => {
          const filters: Record<string, unknown> = {};
          let allowed: string[] = [];
          let limitN: number | null = null;
          const chain = {
            eq: (column: string, value: unknown) => {
              filters[column] = value;
              latestQuery[column] = value;
              return chain;
            },
            in: (column: string, values: string[]) => {
              if (column === 'status') allowed = values;
              filters[column] = values;
              return chain;
            },
            order: (column: string, opts: { ascending: boolean }) => {
              latestQuery.order = [column, opts.ascending];
              return chain;
            },
            limit: (n: number) => {
              limitN = n;
              selectQueries.push({ columns, filters, allowed });
              const matched = rows.filter((r) => {
                if (allowed.length > 0 && !allowed.includes(r.status)) return false;
                if (
                  filters.whatsapp_message_id !== undefined &&
                  r.whatsapp_message_id !== filters.whatsapp_message_id
                ) {
                  return false;
                }
                if (
                  filters.contact_id !== undefined &&
                  r.contact_id !== filters.contact_id
                ) {
                  return false;
                }
                if (
                  filters['broadcasts.account_id'] !== undefined &&
                  r.account_id !== filters['broadcasts.account_id']
                ) {
                  return false;
                }
                return true;
              });
              return Promise.resolve({ data: matched.slice(0, limitN ?? matched.length), error: null });
            },
          };
          return chain;
        },
        update: (patch: Record<string, unknown>) => {
          const filters: Record<string, unknown> = {};
          let allowed: string[] = [];
          const chain = {
            eq: (column: string, value: unknown) => {
              filters[column] = value;
              return chain;
            },
            in: (_column: string, values: string[]) => {
              allowed = values;
              return chain;
            },
            select: () => {
              updates.push({ filters, allowed, patch });
              if (options.failUpdate) {
                return Promise.resolve({ data: null, error: { message: 'boom' } });
              }
              const matched = rows.filter(
                (r) =>
                  allowed.includes(r.status) &&
                  (filters.id === undefined || r.id === filters.id) &&
                  (filters.broadcast_id === undefined || r.broadcast_id === filters.broadcast_id) &&
                  (filters.whatsapp_message_id === undefined ||
                    r.whatsapp_message_id === filters.whatsapp_message_id)
              );
              for (const r of matched) r.status = String(patch.status);
              return Promise.resolve({
                data: matched.map((r) => ({ id: r.id })),
                error: null,
              });
            },
          };
          return chain;
        },
      };
    },
  } as unknown as SupabaseClient;
  return { db, updates, latestQuery, selectQueries };
}

const NOW = new Date('2026-10-16T12:00:00.000Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

describe('applyBroadcastRecipientStatus', () => {
  const event = (status: string) => ({
    accountId: 'acc-1',
    whatsappMessageId: 'wamid.1',
    status,
    occurredAt: '2026-10-16T11:00:00.000Z',
    failure: null,
  });
  const row = (overrides: Partial<FakeRow> = {}): FakeRow => ({
    id: 'r1',
    status: 'sent',
    sent_at: null,
    whatsapp_message_id: 'wamid.1',
    broadcast_id: 'b1',
    account_id: 'acc-1',
    ...overrides,
  });

  it('only updates rows whose current status may precede the incoming one', async () => {
    const { db, updates, selectQueries } = makeDb([row()]);
    await expect(applyBroadcastRecipientStatus(db, event('read'))).resolves.toBe('updated');
    expect(selectQueries[0].filters).toMatchObject({
      whatsapp_message_id: 'wamid.1',
      'broadcasts.account_id': 'acc-1',
    });
    expect(updates[0].filters).toEqual({ id: 'r1', broadcast_id: 'b1' });
    expect(updates[0].allowed).toEqual(['pending', 'sent', 'delivered']);
    expect(updates[0].patch).toEqual({ status: 'read', read_at: '2026-10-16T11:00:00.000Z' });
  });

  it('does not touch a recipient row owned by another account', async () => {
    const { db, updates } = makeDb([row({ account_id: 'acc-other' })]);
    await expect(applyBroadcastRecipientStatus(db, event('read'))).resolves.toBe('skipped');
    expect(updates).toHaveLength(0);
  });

  it('skips every write when no account was resolved', async () => {
    const { db, updates, selectQueries } = makeDb([row()]);
    await expect(
      applyBroadcastRecipientStatus(db, { ...event('read'), accountId: '' })
    ).resolves.toBe('skipped');
    expect(selectQueries).toHaveLength(0);
    expect(updates).toHaveLength(0);
  });

  it('is a no-op when a concurrent webhook already advanced the row', async () => {
    const rows = [row()];
    const { db } = makeDb(rows);
    await applyBroadcastRecipientStatus(db, event('read'));
    await expect(applyBroadcastRecipientStatus(db, event('delivered'))).resolves.toBe('skipped');
    expect(rows[0].status).toBe('read');
  });

  it('refuses failed once the recipient was delivered', async () => {
    const rows = [row({ status: 'delivered' })];
    const { db, updates } = makeDb(rows);
    await expect(
      applyBroadcastRecipientStatus(db, {
        ...event('failed'),
        failure: { code: 131049, title: 'Blocked', details: 'ecosystem' },
      })
    ).resolves.toBe('skipped');
    expect(updates).toHaveLength(0);
    expect(rows[0].status).toBe('delivered');
  });

  it('records the failure reason when a sent row fails', async () => {
    const rows = [row()];
    const { db, updates } = makeDb(rows);
    await expect(
      applyBroadcastRecipientStatus(db, {
        ...event('failed'),
        failure: { code: 131049, title: 'Blocked', details: 'ecosystem' },
      })
    ).resolves.toBe('updated');
    expect(updates[0].allowed).toEqual(['pending', 'sent']);
    expect(updates[0].patch.error_message).toBe('[131049] Blocked: ecosystem');
    expect(rows[0].status).toBe('failed');
  });

  it('skips unknown statuses without touching the database', async () => {
    const { db, updates, selectQueries } = makeDb([row()]);
    await expect(applyBroadcastRecipientStatus(db, event('deleted'))).resolves.toBe('skipped');
    expect(selectQueries).toHaveLength(0);
    expect(updates).toHaveLength(0);
  });

  it('reports a database error', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { db } = makeDb([row()], { failUpdate: true });
    await expect(applyBroadcastRecipientStatus(db, event('read'))).resolves.toBe('error');
    error.mockRestore();
  });
});

describe('isReplyAttributable', () => {
  it('accepts a sent, delivered or read row inside the reply window', () => {
    for (const status of ['sent', 'delivered', 'read']) {
      expect(isReplyAttributable({ id: 'r', status, sent_at: hoursAgo(2) }, NOW)).toBe(true);
    }
  });

  it('rejects a row already replied, failed, or never sent', () => {
    expect(isReplyAttributable({ id: 'r', status: 'replied', sent_at: hoursAgo(2) }, NOW)).toBe(false);
    expect(isReplyAttributable({ id: 'r', status: 'failed', sent_at: hoursAgo(2) }, NOW)).toBe(false);
    expect(isReplyAttributable({ id: 'r', status: 'pending', sent_at: null }, NOW)).toBe(false);
  });

  it('rejects a row sent before the reply window', () => {
    const justOutside = new Date(NOW.getTime() - BROADCAST_REPLY_WINDOW_MS - 1).toISOString();
    expect(isReplyAttributable({ id: 'r', status: 'read', sent_at: justOutside }, NOW)).toBe(false);
  });
});

describe('flagBroadcastReply', () => {
  it('looks up only the most recent recipient row for the contact in the account', async () => {
    const { db, latestQuery } = makeDb([
      { id: 'r1', status: 'read', sent_at: hoursAgo(1), contact_id: 'contact-1', account_id: 'acc-1' },
    ]);
    await expect(flagBroadcastReply(db, 'acc-1', 'contact-1', NOW)).resolves.toBe('updated');
    expect(latestQuery).toMatchObject({
      contact_id: 'contact-1',
      'broadcasts.account_id': 'acc-1',
      order: ['created_at', false],
    });
  });

  it('does not walk back to an older broadcast on a second inbound message', async () => {
    const rows = [
      { id: 'newest', status: 'read', sent_at: hoursAgo(1), contact_id: 'contact-1', account_id: 'acc-1' },
      { id: 'older', status: 'read', sent_at: hoursAgo(30), contact_id: 'contact-1', account_id: 'acc-1' },
    ];
    const { db } = makeDb(rows);
    await flagBroadcastReply(db, 'acc-1', 'contact-1', NOW);
    await expect(flagBroadcastReply(db, 'acc-1', 'contact-1', NOW)).resolves.toBe('skipped');
    expect(rows.map((r) => r.status)).toEqual(['replied', 'read']);
  });

  it('ignores a reply to a broadcast sent outside the window', async () => {
    const rows = [
      { id: 'r1', status: 'delivered', sent_at: hoursAgo(24 * 8), contact_id: 'contact-1', account_id: 'acc-1' },
    ];
    const { db, updates } = makeDb(rows);
    await expect(flagBroadcastReply(db, 'acc-1', 'contact-1', NOW)).resolves.toBe('skipped');
    expect(updates).toHaveLength(0);
  });

  it('guards the update so a concurrent reply cannot flag it twice', async () => {
    const { db, updates } = makeDb([
      { id: 'r1', status: 'sent', sent_at: hoursAgo(1), contact_id: 'contact-1', account_id: 'acc-1' },
    ]);
    await flagBroadcastReply(db, 'acc-1', 'contact-1', NOW);
    expect(updates[0].filters).toEqual({ id: 'r1' });
    expect(updates[0].allowed).not.toContain('replied');
    expect(updates[0].patch).toEqual({ status: 'replied', replied_at: NOW.toISOString() });
  });
});
