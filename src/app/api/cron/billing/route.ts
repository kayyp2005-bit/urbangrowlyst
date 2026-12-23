// GET /api/cron/billing — persist auto-suspensions for workspaces past
// `period_end + grace_days`. Meant to be hit on a schedule (Vercel Cron /
// external pinger). Protected by `x-cron-secret` matching
// `AUTOMATION_CRON_SECRET` (same secret as the automation + flow crons so
// operators only provision one).
//
// Enforcement does NOT depend on this sweep — every send gate derives
// the blocked state on read. The sweep only keeps the stored status (and
// the agency console / client banner) in sync.

import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

import { sweepOverdueAccounts } from '@/lib/agency/billing';
import { supabaseAdmin } from '@/lib/flows/admin-client';

export async function GET(request: Request) {
  const expected = process.env.AUTOMATION_CRON_SECRET;
  if (!expected) {
    return NextResponse.json({ error: 'cron not configured' }, { status: 503 });
  }
  const supplied = request.headers.get('x-cron-secret') ?? '';
  const suppliedBuf = Buffer.from(supplied);
  const expectedBuf = Buffer.from(expected);
  if (
    suppliedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(suppliedBuf, expectedBuf)
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = new Date();
  const suspended = await sweepOverdueAccounts(supabaseAdmin(), now);
  return NextResponse.json({ suspended, sweptAt: now.toISOString() });
}
