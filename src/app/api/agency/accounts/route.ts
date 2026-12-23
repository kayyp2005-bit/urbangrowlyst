// GET /api/agency/accounts — every workspace with owner, billing and
// usage. Agency-admin only. Runs the overdue sweep first so the listed
// stored status matches what enforcement will do.

import { NextResponse } from 'next/server';

import { toErrorResponse } from '@/lib/auth/account';
import { requireAgencyAdmin } from '@/lib/agency/auth';
import {
  evaluateBilling,
  serializeBilling,
  sweepOverdueAccounts,
  type BillingRow,
} from '@/lib/agency/billing';
import type {
  AgencyAccountSummary,
  AgencyAccountUsage,
  AgencyAccountsResponse,
} from '@/lib/agency/types';
import { supabaseAdmin } from '@/lib/flows/admin-client';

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
