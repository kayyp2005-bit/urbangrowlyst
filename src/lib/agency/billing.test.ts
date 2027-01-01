import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import { createFakeDb, type FakeTables } from '@/lib/flows/fake-db.test-helper';

import {
  DEFAULT_GRACE_DAYS,
  addMonths,
  evaluateBilling,
  formatMoney,
  getAccountBillingState,
  isAccountBlocked,
  parsePeriodEnd,
  serializeBilling,
  sweepOverdueAccounts,
  unbilledState,
  type BillingRow,
} from './billing';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-06-15T12:00:00.000Z');

function iso(ms: number): string {
  return new Date(ms).toISOString();
}

describe('addMonths', () => {
  it('adds calendar months and preserves the time of day', () => {
    const start = new Date('2026-03-15T08:30:00.000Z');
    expect(addMonths(start, 1).toISOString()).toBe('2026-04-15T08:30:00.000Z');
    expect(addMonths(start, 3).toISOString()).toBe('2026-06-15T08:30:00.000Z');
  });

  it('clamps the day to the target month length', () => {
    expect(addMonths(new Date('2026-01-31T10:00:00.000Z'), 1).toISOString()).toBe(
      '2026-02-28T10:00:00.000Z',
    );
    // 2028 is a leap year.
    expect(addMonths(new Date('2028-01-31T10:00:00.000Z'), 1).toISOString()).toBe(
      '2028-02-29T10:00:00.000Z',
    );
    expect(addMonths(new Date('2026-08-31T10:00:00.000Z'), 1).toISOString()).toBe(
      '2026-09-30T10:00:00.000Z',
    );
  });

  it('rolls over into the next year', () => {
    expect(addMonths(new Date('2026-12-15T00:00:00.000Z'), 1).toISOString()).toBe(
      '2027-01-15T00:00:00.000Z',
    );
    expect(addMonths(new Date('2026-11-30T23:59:59.999Z'), 3).toISOString()).toBe(
      '2027-02-28T23:59:59.999Z',
    );
  });

  it('does not mutate its input', () => {
    const start = new Date('2026-01-31T00:00:00.000Z');
    addMonths(start, 1);
    expect(start.toISOString()).toBe('2026-01-31T00:00:00.000Z');
  });
});

describe('parsePeriodEnd', () => {
  it('treats a bare YYYY-MM-DD as the end of that UTC day', () => {
    expect(parsePeriodEnd('2026-07-31')?.toISOString()).toBe(
      '2026-07-31T23:59:59.999Z',
    );
  });

  it('honours a full ISO timestamp as-is', () => {
    expect(parsePeriodEnd('2026-07-31T10:00:00.000Z')?.toISOString()).toBe(
      '2026-07-31T10:00:00.000Z',
    );
  });

  it('trims surrounding whitespace', () => {
    expect(parsePeriodEnd('  2026-07-31  ')?.toISOString()).toBe(
      '2026-07-31T23:59:59.999Z',
    );
  });

  it('returns null for empty or invalid values', () => {
    expect(parsePeriodEnd(null)).toBeNull();
    expect(parsePeriodEnd(undefined)).toBeNull();
    expect(parsePeriodEnd('')).toBeNull();
    expect(parsePeriodEnd('   ')).toBeNull();
    expect(parsePeriodEnd('not-a-date')).toBeNull();
    expect(parsePeriodEnd('2026-13-45')).toBeNull();
  });
});

describe('evaluateBilling', () => {
  it('treats a missing row as active and unbilled (never blocked)', () => {
    const state = evaluateBilling(null, NOW);
    expect(state.status).toBe('active');
    expect(state.storedStatus).toBe('active');
    expect(state.blocked).toBe(false);
    expect(state.inGrace).toBe(false);
    expect(state.isOverdue).toBe(false);
    expect(state.periodEnd).toBeNull();
    expect(state.graceEndsAt).toBeNull();
    expect(state.graceDays).toBe(DEFAULT_GRACE_DAYS);
    expect(state.daysUntilDue).toBeNull();
    expect(state.daysOverdue).toBe(0);
    expect(state.plan).toBeNull();
    expect(state.monthlyFee).toBe(0);
    expect(state.currency).toBe('INR');
    expect(state.notes).toBeNull();
  });

  it('keeps an active workspace with a future period active', () => {
    const state = evaluateBilling(
      { account_id: 'a', status: 'active', period_end: iso(NOW.getTime() + 5 * DAY), grace_days: 3 },
      NOW,
    );
    expect(state.status).toBe('active');
    expect(state.blocked).toBe(false);
    expect(state.inGrace).toBe(false);
    expect(state.isOverdue).toBe(false);
    expect(state.daysUntilDue).toBe(5);
    expect(state.daysOverdue).toBe(0);
  });

  it('keeps a trial workspace in trial before its end date', () => {
    const state = evaluateBilling(
      { account_id: 'a', status: 'trial', period_end: iso(NOW.getTime() + 2 * DAY), grace_days: 3 },
      NOW,
    );
    expect(state.status).toBe('trial');
    expect(state.storedStatus).toBe('trial');
    expect(state.blocked).toBe(false);
  });

  it('never blocks a workspace with no period_end', () => {
    for (const status of ['active', 'trial'] as const) {
      const state = evaluateBilling(
        { account_id: 'a', status, period_end: null, grace_days: 0 },
        NOW,
      );
      expect(state.blocked).toBe(false);
      expect(state.status).toBe(status);
      expect(state.periodEnd).toBeNull();
    }
  });

  it('is not overdue exactly at period_end (strictly greater)', () => {
    const state = evaluateBilling(
      { account_id: 'a', status: 'active', period_end: NOW.toISOString(), grace_days: 3 },
      NOW,
    );
    expect(state.isOverdue).toBe(false);
    expect(state.inGrace).toBe(false);
    expect(state.blocked).toBe(false);
  });

  it('derives overdue + inGrace between period_end and grace end', () => {
    const periodEnd = NOW.getTime() - 2 * DAY;
    const state = evaluateBilling(
      { account_id: 'a', status: 'active', period_end: iso(periodEnd), grace_days: 3 },
      NOW,
    );
    expect(state.status).toBe('overdue');
    expect(state.storedStatus).toBe('active');
    expect(state.isOverdue).toBe(true);
    expect(state.inGrace).toBe(true);
    expect(state.blocked).toBe(false);
    expect(state.graceEndsAt?.toISOString()).toBe(iso(periodEnd + 3 * DAY));
    expect(state.daysOverdue).toBe(2);
    expect(state.daysUntilDue).toBe(-2);
  });

  it('does not block exactly at graceEndsAt (blocking is strictly after)', () => {
    const periodEnd = NOW.getTime() - 3 * DAY;
    const state = evaluateBilling(
      { account_id: 'a', status: 'active', period_end: iso(periodEnd), grace_days: 3 },
      NOW,
    );
    expect(state.isOverdue).toBe(true);
    // Still inside the grace window at the boundary instant.
    expect(state.inGrace).toBe(true);
    expect(state.blocked).toBe(false);
    expect(state.status).toBe('overdue');
    expect(state.graceEndsAt?.getTime()).toBe(NOW.getTime());
  });

  it('blocks (auto-overdue) once past period_end + grace_days', () => {
    const periodEnd = NOW.getTime() - 10 * DAY;
    const state = evaluateBilling(
      { account_id: 'a', status: 'active', period_end: iso(periodEnd), grace_days: 3 },
      NOW,
    );
    expect(state.status).toBe('suspended');
    expect(state.storedStatus).toBe('active');
    expect(state.blocked).toBe(true);
    expect(state.inGrace).toBe(false);
    expect(state.isOverdue).toBe(true);
    expect(state.daysOverdue).toBe(10);
  });

  it('applies auto-overdue to trial workspaces past grace too', () => {
    const state = evaluateBilling(
      { account_id: 'a', status: 'trial', period_end: iso(NOW.getTime() - 5 * DAY), grace_days: 3 },
      NOW,
    );
    expect(state.blocked).toBe(true);
    expect(state.status).toBe('suspended');
  });

  it('blocks immediately after period_end when grace_days is 0', () => {
    const state = evaluateBilling(
      { account_id: 'a', status: 'active', period_end: iso(NOW.getTime() - 1000), grace_days: 0 },
      NOW,
    );
    expect(state.blocked).toBe(true);
    expect(state.inGrace).toBe(false);
    expect(state.status).toBe('suspended');
  });

  it('blocks stored suspended workspaces even with a future period_end', () => {
    const state = evaluateBilling(
      {
        account_id: 'a',
        status: 'suspended',
        period_end: iso(NOW.getTime() + 20 * DAY),
        grace_days: 3,
        suspended_at: iso(NOW.getTime() - DAY),
        suspended_reason: 'manual',
      },
      NOW,
    );
    expect(state.blocked).toBe(true);
    expect(state.status).toBe('suspended');
    expect(state.storedStatus).toBe('suspended');
    expect(state.inGrace).toBe(false);
    expect(state.suspendedReason).toBe('manual');
    expect(state.suspendedAt?.toISOString()).toBe(iso(NOW.getTime() - DAY));
  });

  it('normalises odd stored values to safe defaults', () => {
    const state = evaluateBilling(
      {
        account_id: 'a',
        status: 'bogus',
        plan: '  Growth  ',
        monthly_fee: '4999.50',
        currency: '  ',
        grace_days: 999,
        notes: '  called client  ',
        suspended_reason: 'aliens',
      } as unknown as BillingRow,
      NOW,
    );
    expect(state.storedStatus).toBe('active');
    expect(state.status).toBe('active');
    expect(state.plan).toBe('Growth');
    expect(state.monthlyFee).toBe(4999.5);
    expect(state.currency).toBe('INR');
    expect(state.graceDays).toBe(60);
    expect(state.notes).toBe('called client');
    expect(state.suspendedReason).toBeNull();
  });

  it('clamps negative grace_days to 0 and defaults non-numeric to 3', () => {
    expect(
      evaluateBilling({ account_id: 'a', grace_days: -5 }, NOW).graceDays,
    ).toBe(0);
    expect(
      evaluateBilling({ account_id: 'a', grace_days: 'abc' }, NOW).graceDays,
    ).toBe(DEFAULT_GRACE_DAYS);
    expect(
      evaluateBilling({ account_id: 'a', grace_days: null }, NOW).graceDays,
    ).toBe(DEFAULT_GRACE_DAYS);
  });

  it('rounds partial overdue days up to at least 1', () => {
    const state = evaluateBilling(
      { account_id: 'a', status: 'active', period_end: iso(NOW.getTime() - 60_000), grace_days: 3 },
      NOW,
    );
    expect(state.isOverdue).toBe(true);
    expect(state.daysOverdue).toBe(1);
    expect(state.daysUntilDue).toBe(0);
  });

  it('supports a grace window with no expiry deriving nothing', () => {
    const state = unbilledState(NOW);
    expect(state.graceEndsAt).toBeNull();
    expect(state.periodEnd).toBeNull();
  });
});

describe('serializeBilling', () => {
  it('emits ISO strings (or null) for every date field', () => {
    const json = serializeBilling(
      evaluateBilling(
        {
          account_id: 'a',
          status: 'suspended',
          plan: 'Growth',
          monthly_fee: 4999,
          currency: 'INR',
          period_end: '2026-06-10T23:59:59.999Z',
          grace_days: 3,
          notes: 'n',
          suspended_at: '2026-06-14T00:00:00.000Z',
          suspended_reason: 'auto_overdue',
        },
        NOW,
      ),
    );
    expect(json).toMatchObject({
      status: 'suspended',
      storedStatus: 'suspended',
      blocked: true,
      inGrace: false,
      isOverdue: true,
      periodEnd: '2026-06-10T23:59:59.999Z',
      graceEndsAt: '2026-06-13T23:59:59.999Z',
      graceDays: 3,
      daysOverdue: 4,
      plan: 'Growth',
      monthlyFee: 4999,
      currency: 'INR',
      notes: 'n',
      suspendedAt: '2026-06-14T00:00:00.000Z',
      suspendedReason: 'auto_overdue',
    });
    expect(JSON.parse(JSON.stringify(json))).toEqual(json);

    const unbilled = serializeBilling(unbilledState(NOW));
    expect(unbilled.periodEnd).toBeNull();
    expect(unbilled.graceEndsAt).toBeNull();
    expect(unbilled.suspendedAt).toBeNull();
  });
});

describe('formatMoney', () => {
  it('formats whole amounts without decimals', () => {
    const out = formatMoney(5000, 'INR', 'en-IN');
    expect(out).toContain('5,000');
    expect(out).not.toContain('.00');
  });

  it('keeps two decimals for fractional amounts', () => {
    const out = formatMoney(999.5, 'USD', 'en-US');
    expect(out).toContain('999.50');
  });

  it('falls back gracefully for an invalid currency code', () => {
    expect(formatMoney(10, 'NOTACODE', 'en-US')).toContain('10.00');
  });
});

describe('getAccountBillingState / isAccountBlocked', () => {
  function db(tables: FakeTables, failing?: string[]): SupabaseClient {
    return createFakeDb(tables, new Set(failing ?? [])) as unknown as SupabaseClient;
  }

  it('returns the stored row evaluated', async () => {
    const state = await getAccountBillingState(
      db({
        account_billing: [
          {
            account_id: 'a',
            status: 'suspended',
            suspended_at: iso(NOW.getTime() - DAY),
            suspended_reason: 'manual',
          },
        ],
      }),
      'a',
      NOW,
    );
    expect(state.blocked).toBe(true);
    expect(state.suspendedReason).toBe('manual');
  });

  it('selects only member-readable columns (never internal notes)', async () => {
    let selected = '';
    const client = {
      from: () => ({
        select: (cols: string) => {
          selected = cols;
          return {
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          };
        },
      }),
    } as unknown as SupabaseClient;

    await getAccountBillingState(client, 'a', NOW);
    expect(selected).not.toContain('*');
    expect(selected).not.toContain('notes');
    expect(selected).toContain('account_id');
    expect(selected).toContain('status');
    expect(selected).toContain('period_end');
    expect(selected).toContain('grace_days');
  });

  it('fails open when the row is missing', async () => {
    const state = await getAccountBillingState(db({ account_billing: [] }), 'a', NOW);
    expect(state.blocked).toBe(false);
    expect(state.status).toBe('active');
  });

  it('fails open when the lookup errors or throws', async () => {
    const errored = await getAccountBillingState(
      db({ account_billing: [] }, ['account_billing']),
      'a',
      NOW,
    );
    expect(errored.blocked).toBe(false);

    const throwing = {
      from: () => {
        throw new Error('boom');
      },
    } as unknown as SupabaseClient;
    const threw = await getAccountBillingState(throwing, 'a', NOW);
    expect(threw.blocked).toBe(false);
  });

  it('isAccountBlocked mirrors the derived state', async () => {
    const tables: FakeTables = {
      account_billing: [
        { account_id: 'blocked', status: 'suspended' },
        {
          account_id: 'past-grace',
          status: 'active',
          period_end: iso(NOW.getTime() - 10 * DAY),
          grace_days: 3,
        },
        {
          account_id: 'in-grace',
          status: 'active',
          period_end: iso(NOW.getTime() - 1 * DAY),
          grace_days: 3,
        },
      ],
    };
    const client = db(tables);
    expect(await isAccountBlocked(client, 'blocked', NOW)).toBe(true);
    expect(await isAccountBlocked(client, 'past-grace', NOW)).toBe(true);
    expect(await isAccountBlocked(client, 'in-grace', NOW)).toBe(false);
    expect(await isAccountBlocked(client, 'no-row', NOW)).toBe(false);
  });
});

describe('sweepOverdueAccounts', () => {
  it('persists suspended/auto_overdue only for trial/active rows past grace', async () => {
    const future = iso(NOW.getTime() + 5 * DAY);
    const pastGrace = iso(NOW.getTime() - 10 * DAY);
    const inGrace = iso(NOW.getTime() - 1 * DAY);
    const tables: FakeTables = {
      account_billing: [
        { account_id: 'future', status: 'active', period_end: future, grace_days: 3 },
        { account_id: 'past-active', status: 'active', period_end: pastGrace, grace_days: 3 },
        { account_id: 'past-trial', status: 'trial', period_end: pastGrace, grace_days: 3 },
        { account_id: 'grace', status: 'active', period_end: inGrace, grace_days: 3 },
        { account_id: 'no-expiry', status: 'active', period_end: null, grace_days: 3 },
        {
          account_id: 'manual',
          status: 'suspended',
          period_end: pastGrace,
          grace_days: 3,
          suspended_reason: 'manual',
        },
      ],
    };

    const count = await sweepOverdueAccounts(
      createFakeDb(tables) as unknown as SupabaseClient,
      NOW,
    );
    expect(count).toBe(2);

    const byId = Object.fromEntries(
      tables.account_billing.map((r) => [r.account_id, r]),
    );
    expect(byId['future'].status).toBe('active');
    expect(byId['grace'].status).toBe('active');
    expect(byId['no-expiry'].status).toBe('active');
    expect(byId['past-active']).toMatchObject({
      status: 'suspended',
      suspended_reason: 'auto_overdue',
      suspended_at: NOW.toISOString(),
    });
    expect(byId['past-trial']).toMatchObject({
      status: 'suspended',
      suspended_reason: 'auto_overdue',
    });
    // Existing manual suspension is left untouched (not overwritten as auto).
    expect(byId['manual']).toMatchObject({
      status: 'suspended',
      suspended_reason: 'manual',
    });
  });

  it('is idempotent — a second sweep finds nothing left to transition', async () => {
    const tables: FakeTables = {
      account_billing: [
        {
          account_id: 'past',
          status: 'active',
          period_end: iso(NOW.getTime() - 10 * DAY),
          grace_days: 3,
        },
      ],
    };
    const client = createFakeDb(tables) as unknown as SupabaseClient;
    expect(await sweepOverdueAccounts(client, NOW)).toBe(1);
    expect(await sweepOverdueAccounts(client, NOW)).toBe(0);
  });

  it('returns 0 when the lookup fails', async () => {
    const client = createFakeDb(
      { account_billing: [] },
      new Set(['account_billing']),
    ) as unknown as SupabaseClient;
    expect(await sweepOverdueAccounts(client, NOW)).toBe(0);
  });

  it('does not suspend a workspace that paid between the sweep read and update', async () => {
    const pastEnd = iso(NOW.getTime() - 10 * DAY);
    const futureEnd = iso(NOW.getTime() + 10 * DAY);
    const staleRow = {
      account_id: 'racing',
      status: 'active',
      period_end: pastEnd,
      grace_days: 3,
    };
    const liveRow: Record<string, unknown> = { ...staleRow };
    const filters: Array<(row: Record<string, unknown>) => boolean> = [];

    const client = {
      from: () => ({
        select: () => ({
          in: () => ({
            not: async () => ({ data: [{ ...staleRow }], error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          // A payment commits after the sweep selected this row but before
          // its conditional update runs.
          liveRow.status = 'active';
          liveRow.period_end = futureEnd;

          const chain: Record<string, unknown> = {};
          chain.eq = (column: string, value: unknown) => {
            filters.push((row) => row[column] === value);
            return chain;
          };
          chain.in = (column: string, values: unknown[]) => {
            filters.push((row) => values.includes(row[column]));
            return chain;
          };
          chain.select = () => chain;
          chain.then = (resolve: (value: unknown) => unknown) => {
            const matched = filters.every((filter) => filter(liveRow));
            if (matched) Object.assign(liveRow, patch);
            return Promise.resolve({
              data: matched ? [{ account_id: liveRow.account_id }] : [],
              error: null,
            }).then(resolve);
          };
          return chain;
        },
      }),
    } as unknown as SupabaseClient;

    expect(await sweepOverdueAccounts(client, NOW)).toBe(0);
    expect(liveRow).toMatchObject({
      status: 'active',
      period_end: futureEnd,
    });
    expect(liveRow.suspended_reason).toBeUndefined();
  });
});
