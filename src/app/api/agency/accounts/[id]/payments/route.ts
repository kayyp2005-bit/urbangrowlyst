// POST /api/agency/accounts/[id]/payments — record a manual payment.
//
// The `record_billing_payment(...)` RPC extends the paid-until date,
// reactivates the workspace (clearing manual or auto suspension), and
// inserts the ledger row in one transaction. Default period is +1 month
// from max(now, current period_end); an explicit periodEnd overrides.

import { NextResponse } from 'next/server';

import { toErrorResponse } from '@/lib/auth/account';
import { requireAgencyAdmin } from '@/lib/agency/auth';
import {
  addMonths,
  evaluateBilling,
  serializeBilling,
  type BillingRow,
} from '@/lib/agency/billing';
import {
  isUuid,
  validatePaymentInput,
} from '@/lib/agency/validate';
import { supabaseAdmin } from '@/lib/flows/admin-client';
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from '@/lib/rate-limit';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireAgencyAdmin();
    const limit = checkRateLimit(
      `agency-payment:${ctx.user.id}`,
      RATE_LIMITS.adminAction,
    );
    if (!limit.success) return rateLimitResponse(limit);

    const { id } = await params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const validated = validatePaymentInput(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    const input = validated.value;

    const admin = supabaseAdmin();
    const { data: account, error: accountErr } = await admin
      .from('accounts')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    if (accountErr) {
      console.error('[agency] account lookup failed:', accountErr);
      return NextResponse.json(
        { error: 'Failed to load workspace' },
        { status: 500 },
      );
    }
    if (!account) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const { data: billingData, error: billingErr } = await admin
      .from('account_billing')
      .select('*')
      .eq('account_id', id)
      .maybeSingle();
    if (billingErr) {
      console.error('[agency] billing lookup failed:', billingErr);
      return NextResponse.json(
        { error: 'Failed to load billing' },
        { status: 500 },
      );
    }

    const now = new Date();
    const current = evaluateBilling((billingData as BillingRow | null) ?? null, now);

    // Extend from the current paid-until date when it is still in the
    // future (don't lose prepaid days); otherwise start from now.
    const base =
      current.periodEnd && current.periodEnd.getTime() > now.getTime()
        ? current.periodEnd
        : now;
    const periodEnd = input.periodEnd ?? addMonths(base, input.months);
    if (periodEnd.getTime() <= now.getTime()) {
      return NextResponse.json(
        { error: 'periodEnd must be in the future' },
        { status: 400 },
      );
    }
    const periodStart = input.periodStart ?? base;
    const paidAt = input.paidAt ?? now;

    const { data: paymentId, error: rpcErr } = await admin.rpc(
      'record_billing_payment',
      {
        p_account_id: id,
        p_amount: input.amount,
        p_currency: current.currency,
        p_method: input.method,
        p_reference: input.reference,
        p_notes: input.notes,
        p_paid_at: paidAt.toISOString(),
        p_period_start: periodStart.toISOString(),
        p_period_end: periodEnd.toISOString(),
        p_recorded_by: ctx.user.id,
      },
    );

    if (rpcErr) {
      if (rpcErr.code === 'P0002' || /account_not_found/.test(rpcErr.message)) {
        return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
      }
      console.error('[agency] record_billing_payment failed:', rpcErr);
      return NextResponse.json(
        { error: 'Failed to record payment' },
        { status: 500 },
      );
    }

    const { data: updated } = await admin
      .from('account_billing')
      .select('*')
      .eq('account_id', id)
      .maybeSingle();

    return NextResponse.json(
      {
        payment: { id: paymentId },
        billing: serializeBilling(
          evaluateBilling((updated as BillingRow | null) ?? null, now),
        ),
      },
      { status: 201 },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
