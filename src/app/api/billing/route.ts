// GET /api/billing — the signed-in member's view of their workspace
// billing: plan, monthly fee, effective status, paid-until date, grace
// window, and the payment history. Internal agency notes are stripped.

import { NextResponse } from 'next/server';

import { requireRole, toErrorResponse } from '@/lib/auth/account';
import { getAccountBillingState, serializeBilling } from '@/lib/agency/billing';
import type { BillingPaymentPublic, BillingResponse } from '@/lib/agency/types';

interface PaymentRow {
  id: string;
  amount: number | string;
  currency: string;
  method: string;
  reference: string | null;
  paid_at: string | null;
  period_start: string | null;
  period_end: string | null;
}

export async function GET() {
  try {
    const ctx = await requireRole('viewer');

    const state = await getAccountBillingState(ctx.supabase, ctx.accountId);
    // Internal notes stay agency-side; everything else is the client's
    // own billing record and is visible to every member.
    const { notes, ...publicBilling } = serializeBilling(state);
    void notes;

    let payments: BillingPaymentPublic[] = [];
    try {
      const { data, error } = await ctx.supabase
        .from('billing_payments')
        .select(
          'id, amount, currency, method, reference, paid_at, period_start, period_end',
        )
        .eq('account_id', ctx.accountId)
        .order('paid_at', { ascending: false })
        .limit(24);
      if (error) {
        console.error('[billing] payments lookup failed:', error);
      } else {
        payments = ((data ?? []) as PaymentRow[]).map((row) => ({
          id: row.id,
          amount: Number(row.amount) || 0,
          currency: row.currency || 'INR',
          method: row.method,
          reference: row.reference,
          paid_at: row.paid_at,
          period_start: row.period_start,
          period_end: row.period_end,
        }));
      }
    } catch (err) {
      // Fail open: a billing-history hiccup shouldn't blank the page.
      console.error('[billing] payments lookup threw:', err);
    }

    const payload: BillingResponse = {
      billing: publicBilling,
      payments,
    };
    return NextResponse.json(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
