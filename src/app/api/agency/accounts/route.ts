// GET  /api/agency/accounts — every workspace with owner, billing and
//                            usage. Agency-admin only.
// POST /api/agency/accounts — create a client workspace + owner login.
//
// GET runs the overdue sweep first so the listed stored status matches
// what enforcement will do.
//
// POST relies on the on_auth_user_created trigger (handle_new_user) to
// insert the account + owner profile for the new auth user, then renames
// the account to the workspace name. The temporary password is returned
// once and never stored or logged.

import { NextResponse } from 'next/server';

import { toErrorResponse } from '@/lib/auth/account';
import { requireAgencyAdmin } from '@/lib/agency/auth';
import {
  evaluateBilling,
  serializeBilling,
  sweepOverdueAccounts,
  type BillingRow,
} from '@/lib/agency/billing';
import { generateTempPassword } from '@/lib/agency/password';
import {
  validateCreateClientInput,
} from '@/lib/agency/validate';
import type {
  AgencyAccountSummary,
  AgencyAccountUsage,
  AgencyAccountsResponse,
  AgencyCreateClientResponse,
} from '@/lib/agency/types';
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

interface OwnerProfileRow {
  user_id: string;
  full_name: string | null;
  email: string | null;
}

interface UsageRow {
  account_id: string;
  members: number | string;
  contacts: number | string;
  conversations: number | string;
  messages_30d: number | string;
}

export async function GET() {
  try {
    await requireAgencyAdmin();
    const admin = supabaseAdmin();
    const now = new Date();

    // Best-effort: persist auto-suspensions for workspaces past grace.
    // Enforcement itself derives blocked state on read, so a failure
    // here never affects what the list shows.
    try {
      await sweepOverdueAccounts(admin, now);
    } catch (err) {
      console.error('[agency] sweep during list failed:', err);
    }

    const [accountsRes, billingRes, usageRes] = await Promise.all([
      admin
        .from('accounts')
        .select('id, name, owner_user_id, created_at, default_currency')
        .order('created_at', { ascending: false }),
      admin.from('account_billing').select('*'),
      admin.rpc('agency_account_usage', {}),
    ]);

    if (accountsRes.error) {
      console.error('[agency] accounts lookup failed:', accountsRes.error);
      return NextResponse.json(
        { error: 'Failed to load workspaces' },
        { status: 500 },
      );
    }

    const accounts = (accountsRes.data ?? []) as AccountRow[];
    const billingByAccount = new Map<string, BillingRow>();
    for (const row of (billingRes.data ?? []) as BillingRow[]) {
      billingByAccount.set(row.account_id, row);
    }
    const usageByAccount = new Map<string, AgencyAccountUsage>();
    for (const row of (usageRes.data ?? []) as UsageRow[]) {
      usageByAccount.set(row.account_id, {
        members: Number(row.members) || 0,
        contacts: Number(row.contacts) || 0,
        conversations: Number(row.conversations) || 0,
        messages30d: Number(row.messages_30d) || 0,
      });
    }

    const ownerIds = Array.from(
      new Set(
        accounts
          .map((a) => a.owner_user_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );
    const ownerByUserId = new Map<string, OwnerProfileRow>();
    if (ownerIds.length > 0) {
      const { data: owners, error: ownersErr } = await admin
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', ownerIds);
      if (ownersErr) {
        console.error('[agency] owner profiles lookup failed:', ownersErr);
      }
      for (const p of (owners ?? []) as OwnerProfileRow[]) {
        ownerByUserId.set(p.user_id, p);
      }
    }

    const summaries: AgencyAccountSummary[] = accounts.map((account) => {
      const ownerProfile = account.owner_user_id
        ? ownerByUserId.get(account.owner_user_id)
        : undefined;
      return {
        id: account.id,
        name: account.name,
        createdAt: account.created_at,
        owner: account.owner_user_id
          ? {
              userId: account.owner_user_id,
              name: ownerProfile?.full_name ?? null,
              email: ownerProfile?.email ?? null,
            }
          : null,
        billing: serializeBilling(
          evaluateBilling(billingByAccount.get(account.id) ?? null, now),
        ),
        usage: usageByAccount.get(account.id) ?? {
          members: 0,
          contacts: 0,
          conversations: 0,
          messages30d: 0,
        },
      };
    });

    const payload: AgencyAccountsResponse = {
      accounts: summaries,
      generatedAt: now.toISOString(),
    };
    return NextResponse.json(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}

function isDuplicateEmailError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  if (code === 'email_exists' || code === 'user_already_exists') return true;
  return (
    typeof message === 'string' &&
    /already (?:been )?registered|already exists/i.test(message)
  );
}

export async function POST(request: Request) {
  try {
    const ctx = await requireAgencyAdmin();
    const limit = await checkRateLimit(
      `agency-create:${ctx.user.id}`,
      RATE_LIMITS.adminAction,
    );
    if (!limit.success) return rateLimitResponse(limit);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      body = null;
    }
    const parsed = validateCreateClientInput(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const input = parsed.value;

    const admin = supabaseAdmin();
    const password = generateTempPassword();
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: input.ownerEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: input.ownerName },
    });
    if (createErr) {
      if (isDuplicateEmailError(createErr)) {
        return NextResponse.json(
          { error: 'A login with this email already exists' },
          { status: 409 },
        );
      }
      console.error('[agency] client auth creation failed:', createErr);
      return NextResponse.json(
        { error: 'Failed to create the client workspace' },
        { status: 500 },
      );
    }
    const userId = created?.user?.id;
    if (!userId) {
      console.error('[agency] client auth creation returned no user');
      return NextResponse.json(
        { error: 'Failed to create the client workspace' },
        { status: 500 },
      );
    }

    const cleanup = async (accountId?: string | null) => {
      if (accountId) {
        try {
          await admin.from('accounts').delete().eq('id', accountId);
        } catch (err) {
          console.error('[agency] client cleanup (account) failed:', err);
        }
      }
      try {
        await admin.auth.admin.deleteUser(userId);
      } catch (err) {
        console.error('[agency] client cleanup (auth user) failed:', err);
      }
    };

    // The trigger creates the account + owner profile; if it failed we
    // must not leave an orphaned login behind.
    const { data: profile, error: profileErr } = await admin
      .from('profiles')
      .select('account_id')
      .eq('user_id', userId)
      .maybeSingle();
    const accountId =
      (profile as { account_id?: string | null } | null)?.account_id ?? null;
    if (profileErr || !accountId) {
      console.error(
        '[agency] new client bootstrap failed:',
        profileErr ?? 'missing profile/account',
      );
      await cleanup();
      return NextResponse.json(
        { error: 'Failed to create the client workspace' },
        { status: 500 },
      );
    }

    const { data: renamed, error: renameErr } = await admin
      .from('accounts')
      .update({ name: input.workspaceName })
      .eq('id', accountId)
      .select('id, name')
      .maybeSingle();
    if (renameErr || !renamed) {
      console.error(
        '[agency] client workspace rename failed:',
        renameErr ?? 'no row updated',
      );
      await cleanup(accountId);
      return NextResponse.json(
        { error: 'Failed to create the client workspace' },
        { status: 500 },
      );
    }

    const payload: AgencyCreateClientResponse = {
      account: { id: accountId, name: input.workspaceName },
      owner: { name: input.ownerName, email: input.ownerEmail },
      password,
    };
    return NextResponse.json(payload, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
