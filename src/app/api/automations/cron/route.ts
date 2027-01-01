import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/automations/admin-client'
import {
  claimPendingExecution,
  expireAwaitingReplies,
  requeueStalledExecutions,
  resumePendingExecution,
} from '@/lib/automations/engine'
import type { AutomationContext } from '@/lib/automations/engine'
import {
  evaluateBilling,
  isAccountBlocked,
  type BillingRow,
} from '@/lib/agency/billing'

/**
 * Drain due `automation_pending_executions` rows. Meant to be hit
 * on a schedule (Vercel Cron / external pinger) — requires a shared
 * secret via the `x-cron-secret` header to match
 * `AUTOMATION_CRON_SECRET`.
 *
 * The claim step (status = 'running') serves as a simple lock so
 * overlapping invocations don't double-process rows. Best-effort
 * only; expensive SELECT ... FOR UPDATE is avoided in favor of a
 * two-step UPDATE-by-id.
 */
export async function GET(request: Request) {
  const expected = process.env.AUTOMATION_CRON_SECRET
  if (!expected) {
    return NextResponse.json({ error: 'cron not configured' }, { status: 503 })
  }
  const supplied = request.headers.get('x-cron-secret') ?? ''
  const suppliedBuf = Buffer.from(supplied)
  const expectedBuf = Buffer.from(expected)
  if (
    suppliedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(suppliedBuf, expectedBuf)
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Close out wait_for_reply runs whose 24h reply window lapsed. The
  // webhook already refuses to resume them; this just settles their
  // status and explains the outcome on the log.
  const expired = await expireAwaitingReplies()
  const requeued = await requeueStalledExecutions()

  const admin = supabaseAdmin()
  const now = new Date()

  // Parked executions for blocked workspaces must be excluded before
  // LIMIT, otherwise they can fill the batch forever and starve paying
  // clients. Fail open if the billing lookup itself fails. For a very
  // large agency this belongs in a SQL function instead of a URL filter.
  const { data: billingRows, error: billingError } = await admin
    .from('account_billing')
    .select('account_id, status, period_end, grace_days')
  if (billingError) {
    console.error('[automations/cron] billing lookup failed:', billingError)
  }
  const blockedIds = (billingRows ?? [])
    .filter((row) => evaluateBilling(row as BillingRow, now).blocked)
    .map((row) => row.account_id as string)

  const basePending = admin
    .from('automation_pending_executions')
    .select('*')
    .eq('status', 'pending')
    .lte('run_at', now.toISOString())
  const pendingQuery =
    blockedIds.length > 0
      ? basePending.not('account_id', 'in', `(${blockedIds.join(',')})`)
      : basePending
  const { data: due, error } = await pendingQuery
    .order('run_at', { ascending: true })
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!due || due.length === 0) return NextResponse.json({ processed: 0, expired, requeued })

  let processed = 0
  let skipped = 0
  const blockedAccounts = new Map<string, boolean>()
  for (const row of due) {
    const rowAccountId = row.account_id as string
    let blocked = blockedAccounts.get(rowAccountId)
    if (blocked === undefined) {
      blocked = await isAccountBlocked(admin, rowAccountId)
      blockedAccounts.set(rowAccountId, blocked)
    }
    // Suspended workspaces keep their pending executions parked (not
    // claimed, not failed) so nothing is lost — once the workspace is
    // reactivated the next sweep picks them up.
    if (blocked) {
      skipped++
      continue
    }

    if (!(await claimPendingExecution(row.id as string))) continue

    await resumePendingExecution({
      id: row.id as string,
      automation_id: row.automation_id as string,
      // account_id is NOT NULL on automation_pending_executions
      // post-017; the engine uses it for tenant-scoped lookups.
      account_id: row.account_id as string,
      user_id: row.user_id as string,
      contact_id: (row.contact_id as string | null) ?? null,
      log_id: (row.log_id as string | null) ?? null,
      parent_step_id: (row.parent_step_id as string | null) ?? null,
      branch: (row.branch as 'yes' | 'no' | null) ?? null,
      next_step_position: row.next_step_position as number,
      parked_step_id: (row.parked_step_id as string | null) ?? null,
      context: (row.context as AutomationContext) ?? {},
    })
    processed++
  }

  return NextResponse.json({ processed, expired, requeued, skipped })
}
