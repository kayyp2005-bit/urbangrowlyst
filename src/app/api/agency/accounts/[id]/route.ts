// GET    /api/agency/accounts/[id] — workspace detail (owner, members,
//                                     billing, payments, usage).
// PATCH  /api/agency/accounts/[id] — update plan/fee/period/grace/notes
//                                     or manually suspend / reactivate.
// DELETE /api/agency/accounts/[id] — permanently delete the workspace and
//                                     every member login, including the owner.

import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';

import { toErrorResponse } from '@/lib/auth/account';
import { isAgencyAdminEmail } from '@/lib/agency/allowlist';
import { requireAgencyAdmin } from '@/lib/agency/auth';
import {
  evaluateBilling,
  serializeBilling,
  type BillingRow,
} from '@/lib/agency/billing';
import type {
  AgencyAccountDetailResponse,
  AgencyAccountMember,
  AgencyAccountUsage,
  AgencyPayment,
} from '@/lib/agency/types';
import { isUuid, validateBillingPatch } from '@/lib/agency/validate';
import { supabaseAdmin } from '@/lib/flows/admin-client';
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from '@/lib/rate-limit';

interface AccountRow {
  id: string;
  name: string;
  owner_user_id: string | null;
  created_at: string;
  default_currency: string | null;
}

interface ProfileRow {
  user_id: string;
  full_name: string | null;
  email: string | null;
  account_role: string | null;
}

interface PaymentRow {
  id: string;
  amount: number | string;
  currency: string;
  method: string;
  reference: string | null;
  notes: string | null;
  paid_at: string;
  period_start: string | null;
  period_end: string | null;
  created_at: string | null;
}

interface UsageRow {
  account_id: string;
  members: number | string;
  contacts: number | string;
  conversations: number | string;
  messages_30d: number | string;
}

function toUsage(row: UsageRow | undefined): AgencyAccountUsage {
  return {
    members: Number(row?.members) || 0,
    contacts: Number(row?.contacts) || 0,
    conversations: Number(row?.conversations) || 0,
    messages30d: Number(row?.messages_30d) || 0,
  };
}

function toPayment(row: PaymentRow): AgencyPayment {
  return {
    id: row.id,
    amount: Number(row.amount) || 0,
    currency: row.currency || 'INR',
    method: row.method,
    reference: row.reference,
    notes: row.notes,
    paidAt: row.paid_at,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    createdAt: row.created_at,
  };
}

async function loadAccount(admin: SupabaseClient, id: string) {
  const { data, error } = await admin
    .from('accounts')
    .select('id, name, owner_user_id, created_at, default_currency')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('[agency] account lookup failed:', error);
    return null;
  }
  return (data as AccountRow | null) ?? null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAgencyAdmin();
    const { id } = await params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const admin = supabaseAdmin();
    const account = await loadAccount(admin, id);
    if (!account) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const [billingRes, paymentsRes, membersRes, usageRes] = await Promise.all([
      admin.from('account_billing').select('*').eq('account_id', id).maybeSingle(),
      admin
        .from('billing_payments')
        .select(
          'id, amount, currency, method, reference, notes, paid_at, period_start, period_end, created_at',
        )
        .eq('account_id', id)
        .order('paid_at', { ascending: false })
        .limit(50),
      admin
        .from('profiles')
        .select('user_id, full_name, email, account_role')
        .eq('account_id', id),
      admin.rpc('agency_account_usage', { p_account_id: id }),
    ]);

    if (billingRes.error) {
      console.error('[agency] billing lookup failed:', billingRes.error);
    }
    if (paymentsRes.error) {
      console.error('[agency] payments lookup failed:', paymentsRes.error);
    }
    if (membersRes.error) {
      console.error('[agency] members lookup failed:', membersRes.error);
    }
    if (usageRes.error) {
      console.error('[agency] usage lookup failed:', usageRes.error);
    }

    const now = new Date();
    const billingRow = (billingRes.data as BillingRow | null) ?? null;
    const members = ((membersRes.data ?? []) as ProfileRow[]).map(
      (m): AgencyAccountMember => ({
        userId: m.user_id,
        name: m.full_name,
        email: m.email,
        accountRole: m.account_role,
      }),
    );
    const ownerMember = account.owner_user_id
      ? members.find((m) => m.userId === account.owner_user_id)
      : undefined;

    let ownerEmail = ownerMember?.email ?? null;
    if (!ownerEmail && account.owner_user_id) {
      // Profile row missing an email — fall back to the auth user so the
      // agency can still contact the owner.
      try {
        const { data: authUser } = await admin.auth.admin.getUserById(
          account.owner_user_id,
        );
        ownerEmail = authUser?.user?.email ?? null;
      } catch (err) {
        console.error('[agency] owner auth lookup failed:', err);
      }
    }

    const usageRows = (usageRes.data ?? []) as UsageRow[];
    const payload: AgencyAccountDetailResponse = {
      account: {
        id: account.id,
        name: account.name,
        createdAt: account.created_at,
        ownerUserId: account.owner_user_id ?? '',
        defaultCurrency: account.default_currency,
      },
      owner: account.owner_user_id
        ? {
            userId: account.owner_user_id,
            name: ownerMember?.name ?? null,
            email: ownerEmail,
          }
        : null,
      billing: serializeBilling(evaluateBilling(billingRow, now)),
      payments: ((paymentsRes.data ?? []) as PaymentRow[]).map(toPayment),
      members,
      usage: toUsage(usageRows[0]),
    };
    return NextResponse.json(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAgencyAdmin();
    const { id } = await params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const validated = validateBillingPatch(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    const patch = validated.value;

    const admin = supabaseAdmin();
    const account = await loadAccount(admin, id);
    if (!account) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const { data: currentData, error: currentErr } = await admin
      .from('account_billing')
      .select('*')
      .eq('account_id', id)
      .maybeSingle();
    if (currentErr) {
      console.error('[agency] billing lookup failed:', currentErr);
      return NextResponse.json(
        { error: 'Failed to load billing' },
        { status: 500 },
      );
    }

    const now = new Date();
    const currentRow = (currentData as BillingRow | null) ?? null;
    const current = evaluateBilling(currentRow, now);

    // Merge the patch over the stored row (or defaults for a workspace
    // that has never been billed).
    const nextPlan = patch.plan !== undefined ? patch.plan : current.plan;
    const nextFee =
      patch.monthlyFee !== undefined ? patch.monthlyFee : current.monthlyFee;
    const nextCurrency = patch.currency ?? current.currency;
    const nextGrace =
      patch.graceDays !== undefined ? patch.graceDays : current.graceDays;
    const nextNotes = patch.notes !== undefined ? patch.notes : current.notes;
    const nextPeriodEnd =
      patch.periodEnd !== undefined
        ? patch.periodEnd
          ? new Date(patch.periodEnd)
          : null
        : current.periodEnd;

    let nextStatus = patch.status ?? current.storedStatus;
    let suspendedAt: string | null = currentRow?.suspended_at ?? null;
    let suspendedReason: string | null = currentRow?.suspended_reason ?? null;

    if (patch.status !== undefined) {
      if (patch.status === 'suspended') {
        if (current.storedStatus !== 'suspended') {
          suspendedAt = now.toISOString();
          suspendedReason = 'manual';
        }
      } else {
        suspendedAt = null;
        suspendedReason = null;
      }
    } else if (
      current.storedStatus === 'suspended' &&
      current.suspendedReason === 'auto_overdue' &&
      (nextPeriodEnd === null || nextPeriodEnd.getTime() > now.getTime())
    ) {
      // Extending the paid-until date past now implicitly clears an
      // automatic overdue suspension. A manual suspension still needs an
      // explicit status change so the agency can't lift it by accident.
      nextStatus = 'active';
      suspendedAt = null;
      suspendedReason = null;
    }

    if (nextStatus === 'suspended' && !suspendedAt) {
      suspendedAt = now.toISOString();
      suspendedReason = suspendedReason ?? 'manual';
    }

    const upsertRow = {
      account_id: id,
      plan: nextPlan,
      monthly_fee: nextFee,
      currency: nextCurrency,
      status: nextStatus,
      period_end: nextPeriodEnd ? nextPeriodEnd.toISOString() : null,
      grace_days: nextGrace,
      notes: nextNotes,
      suspended_at: suspendedAt,
      suspended_reason: suspendedReason,
      updated_at: now.toISOString(),
    };

    const { data: updated, error: upsertErr } = await admin
      .from('account_billing')
      .upsert(upsertRow, { onConflict: 'account_id' })
      .select('*')
      .single();
    if (upsertErr || !updated) {
      console.error('[agency] billing update failed:', upsertErr);
      return NextResponse.json(
        { error: 'Failed to update billing' },
        { status: 500 },
      );
    }

    return NextResponse.json({
      billing: serializeBilling(evaluateBilling(updated as BillingRow, now)),
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

interface DeleteMemberRow {
  user_id: string;
  email: string | null;
}

function isMissingAuthUserError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const { message, status } = error as { message?: unknown; status?: unknown };
  if (status === 404) return true;
  return typeof message === 'string' && /not found/i.test(message);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireAgencyAdmin();
    const limit = await checkRateLimit(
      `agency-delete:${ctx.user.id}`,
      RATE_LIMITS.adminAction,
    );
    if (!limit.success) return rateLimitResponse(limit);

    const { id } = await params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const admin = supabaseAdmin();
    const account = await loadAccount(admin, id);
    if (!account) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const { data: memberRows, error: membersErr } = await admin
      .from('profiles')
      .select('user_id, email')
      .eq('account_id', id);
    if (membersErr) {
      console.error('[agency] delete members lookup failed:', membersErr);
      return NextResponse.json(
        { error: 'Failed to delete the client workspace' },
        { status: 500 },
      );
    }

    const memberIds: string[] = [];
    const memberEmails = new Map<string, string | null>();
    for (const row of (memberRows ?? []) as DeleteMemberRow[]) {
      if (!row.user_id || memberIds.includes(row.user_id)) continue;
      memberIds.push(row.user_id);
      memberEmails.set(row.user_id, row.email ?? null);
    }
    if (account.owner_user_id && !memberIds.includes(account.owner_user_id)) {
      memberIds.push(account.owner_user_id);
      memberEmails.set(account.owner_user_id, null);
    }

    // Never delete a workspace the caller belongs to: that would remove the
    // agency administrator's own login along with the workspace.
    if (memberIds.includes(ctx.user.id)) {
      return NextResponse.json(
        { error: "You can't delete a workspace you are a member of." },
        { status: 409 },
      );
    }

    // Protect any other agency administrator's login too. A missing profile
    // email falls back to the auth user so the allowlist check stays honest.
    for (const userId of memberIds) {
      let email = memberEmails.get(userId) ?? null;
      if (!email) {
        try {
          const { data } = await admin.auth.admin.getUserById(userId);
          email = data?.user?.email ?? null;
        } catch (err) {
          console.error('[agency] delete owner email lookup failed:', err);
        }
      }
      if (isAgencyAdminEmail(email)) {
        return NextResponse.json(
          { error: "You can't delete an agency administrator's workspace." },
          { status: 409 },
        );
      }
    }

    // Delete the workspace first: every account-owned table cascades from
    // `accounts`, and removing the row releases the owner_user_id RESTRICT
    // lock that otherwise stops the owner's auth user from being deleted.
    const { error: deleteAccountErr } = await admin
      .from('accounts')
      .delete()
      .eq('id', id);
    if (deleteAccountErr) {
      console.error('[agency] delete workspace failed:', deleteAccountErr);
      return NextResponse.json(
        { error: 'Failed to delete the client workspace' },
        { status: 500 },
      );
    }

    // Now remove every login that belonged to the workspace. An auth user
    // that is already gone counts as done; any other failure is reported so
    // the agency admin can remove it from Supabase → Authentication → Users.
    let loginsDeleted = 0;
    const loginsFailed: string[] = [];
    for (const userId of memberIds) {
      try {
        const { error } = await admin.auth.admin.deleteUser(userId);
        if (!error || isMissingAuthUserError(error)) {
          loginsDeleted += 1;
          continue;
        }
        console.error('[agency] delete login failed:', userId, error);
        loginsFailed.push(userId);
      } catch (err) {
        console.error('[agency] delete login failed:', userId, err);
        loginsFailed.push(userId);
      }
    }

    if (loginsFailed.length > 0) {
      return NextResponse.json(
        {
          error:
            'The workspace was deleted, but some logins could not be removed. Remove them in Supabase → Authentication → Users.',
          workspaceDeleted: true,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, loginsDeleted });
  } catch (err) {
    return toErrorResponse(err);
  }
}
