import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeTables } from '@/lib/flows/fake-db.test-helper';

const h = vi.hoisted(() => ({
  tables: {} as FakeTables,
  failingTables: new Set<string>(),
  expire: vi.fn(async () => 0),
  requeue: vi.fn(async () => 0),
  claim: vi.fn<(id: string) => Promise<boolean>>(async () => true),
  resume: vi.fn<(run: Record<string, unknown>) => Promise<void>>(
    async () => undefined,
  ),
}));

vi.mock('@/lib/automations/admin-client', async () => {
  const { createFakeDb } = await import('@/lib/flows/fake-db.test-helper');
  return {
    supabaseAdmin: () =>
      createFakeDb(h.tables, h.failingTables),
  };
});

vi.mock('@/lib/automations/engine', () => ({
  expireAwaitingReplies: h.expire,
  requeueStalledExecutions: h.requeue,
  claimPendingExecution: h.claim,
  resumePendingExecution: h.resume,
}));

import { GET } from './route';

const SECRET = 'cron-test-secret';
const ORIGINAL_SECRET = process.env.AUTOMATION_CRON_SECRET;
const BLOCKED_ID = '11111111-1111-4111-8111-111111111111';
const PAST_GRACE_ID = '22222222-2222-4222-8222-222222222222';
const IN_GRACE_ID = '33333333-3333-4333-8333-333333333333';
const ACTIVE_ID = '44444444-4444-4444-8444-444444444444';

const DAY = 24 * 60 * 60 * 1000;

function iso(offsetMs: number): string {
  return new Date(Date.now() + offsetMs).toISOString();
}

function pendingRow(
  id: string,
  accountId: string,
  runAt: string,
): Record<string, unknown> {
  return {
    id,
    automation_id: 'auto-1',
    account_id: accountId,
    user_id: 'user-1',
    contact_id: 'contact-1',
    log_id: 'log-1',
    parent_step_id: null,
    branch: null,
    next_step_position: 1,
    parked_step_id: null,
    context: {},
    status: 'pending',
    run_at: runAt,
  };
}

function get() {
  return GET(
    new Request('http://t/api/automations/cron', {
      headers: { 'x-cron-secret': SECRET },
    }),
  );
}

beforeEach(() => {
  process.env.AUTOMATION_CRON_SECRET = SECRET;
  h.tables = {};
  h.failingTables = new Set();
  h.expire.mockClear();
  h.requeue.mockClear();
  h.claim.mockClear();
  h.resume.mockClear();
});

afterEach(() => {
  if (ORIGINAL_SECRET === undefined) delete process.env.AUTOMATION_CRON_SECRET;
  else process.env.AUTOMATION_CRON_SECRET = ORIGINAL_SECRET;
});

describe('GET /api/automations/cron billing filtering', () => {
  it('excludes blocked workspaces before LIMIT so parked rows cannot starve paying clients', async () => {
    const future = iso(30 * DAY);
    h.tables = {
      account_billing: [
        { account_id: BLOCKED_ID, status: 'suspended', period_end: future, grace_days: 3 },
        { account_id: ACTIVE_ID, status: 'active', period_end: future, grace_days: 3 },
      ],
      automation_pending_executions: [
        ...Array.from({ length: 50 }, (_, i) =>
          pendingRow(`blocked-${i}`, BLOCKED_ID, iso(-60 * DAY + i * 1000)),
        ),
        pendingRow('active-1', ACTIVE_ID, iso(-60 * DAY + 50 * 1000)),
      ],
    };

    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      processed: 1,
      expired: 0,
      requeued: 0,
      skipped: 0,
    });
    expect(h.resume).toHaveBeenCalledTimes(1);
    expect(h.resume.mock.calls[0][0]).toMatchObject({
      id: 'active-1',
      account_id: ACTIVE_ID,
    });
  });

  it('skips both manually suspended and auto-overdue accounts, but keeps in-grace accounts', async () => {
    h.tables = {
      account_billing: [
        {
          account_id: BLOCKED_ID,
          status: 'suspended',
          period_end: iso(30 * DAY),
          grace_days: 3,
        },
        {
          account_id: PAST_GRACE_ID,
          status: 'active',
          period_end: iso(-10 * DAY),
          grace_days: 3,
        },
        {
          account_id: IN_GRACE_ID,
          status: 'active',
          period_end: iso(-1 * DAY),
          grace_days: 3,
        },
        {
          account_id: ACTIVE_ID,
          status: 'active',
          period_end: iso(30 * DAY),
          grace_days: 3,
        },
      ],
      automation_pending_executions: [
        pendingRow('blocked-1', BLOCKED_ID, iso(-4 * 60 * 1000)),
        pendingRow('past-grace-1', PAST_GRACE_ID, iso(-3 * 60 * 1000)),
        pendingRow('in-grace-1', IN_GRACE_ID, iso(-2 * 60 * 1000)),
        pendingRow('active-1', ACTIVE_ID, iso(-1 * 60 * 1000)),
      ],
    };

    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      processed: 2,
      expired: 0,
      requeued: 0,
      skipped: 0,
    });
    expect(h.resume.mock.calls.map(([run]) => run.id)).toEqual([
      'in-grace-1',
      'active-1',
    ]);
  });

  it('fails open when the billing lookup fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    h.failingTables = new Set(['account_billing']);
    h.tables = {
      account_billing: [],
      automation_pending_executions: [
        pendingRow('active-1', ACTIVE_ID, iso(-60 * 1000)),
      ],
    };

    try {
      const res = await get();
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        processed: 1,
        expired: 0,
        requeued: 0,
        skipped: 0,
      });
      expect(h.resume).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
