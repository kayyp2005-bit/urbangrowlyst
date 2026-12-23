import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeTables } from '@/lib/flows/fake-db.test-helper';

const h = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
}));

vi.mock('@/lib/flows/admin-client', async () => {
  const { createFakeDb } = await import('@/lib/flows/fake-db.test-helper');
  return { supabaseAdmin: () => createFakeDb(h.tables as FakeTables) };
});

import { GET } from './route';

const DAY = 24 * 60 * 60 * 1000;
const SECRET = 'billing-cron-secret';
const ORIGINAL_SECRET = process.env.AUTOMATION_CRON_SECRET;

function request(secret?: string) {
  return GET(
    new Request('http://t/api/cron/billing', {
      headers: secret === undefined ? undefined : { 'x-cron-secret': secret },
    }),
  );
}

beforeEach(() => {
  process.env.AUTOMATION_CRON_SECRET = SECRET;
  h.tables = {
    account_billing: [
      {
        account_id: 'past',
        status: 'active',
        period_end: new Date(Date.now() - 10 * DAY).toISOString(),
        grace_days: 3,
      },
      {
        account_id: 'grace',
        status: 'active',
        period_end: new Date(Date.now() - 1 * DAY).toISOString(),
        grace_days: 3,
      },
      {
        account_id: 'future',
        status: 'active',
        period_end: new Date(Date.now() + 10 * DAY).toISOString(),
        grace_days: 3,
      },
    ],
  };
});

afterEach(() => {
  if (ORIGINAL_SECRET === undefined) delete process.env.AUTOMATION_CRON_SECRET;
  else process.env.AUTOMATION_CRON_SECRET = ORIGINAL_SECRET;
});

describe('GET /api/cron/billing', () => {
  it('returns 503 when AUTOMATION_CRON_SECRET is not configured', async () => {
    delete process.env.AUTOMATION_CRON_SECRET;
    const res = await request(SECRET);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'cron not configured' });
    expect(h.tables.account_billing[0].status).toBe('active');
  });

  it('rejects a missing, wrong or same-length-wrong secret with 401', async () => {
    expect((await request()).status).toBe(401);
    expect((await request('nope')).status).toBe(401);
    expect((await request('x'.repeat(SECRET.length))).status).toBe(401);
    expect(h.tables.account_billing[0].status).toBe('active');
  });

  it('sweeps past-grace workspaces and reports the count', async () => {
    const res = await request(SECRET);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.suspended).toBe(1);
    expect(typeof body.sweptAt).toBe('string');

    const byId = Object.fromEntries(
      h.tables.account_billing.map((r) => [r.account_id, r]),
    );
    expect(byId.past).toMatchObject({
      status: 'suspended',
      suspended_reason: 'auto_overdue',
    });
    expect(byId.grace.status).toBe('active');
    expect(byId.future.status).toBe('active');
  });

  it('is idempotent — a second run suspends nothing more', async () => {
    expect((await (await request(SECRET)).json()).suspended).toBe(1);
    const second = await (await request(SECRET)).json();
    expect(second.suspended).toBe(0);
  });
});
