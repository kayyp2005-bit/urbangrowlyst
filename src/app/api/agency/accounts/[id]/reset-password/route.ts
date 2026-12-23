// POST /api/agency/accounts/[id]/reset-password — set a fresh temporary
// password on the workspace owner's login and return it once.
//
// The agency operator shares the temporary password with the owner over
// a trusted channel; the owner can change it in Settings → Profile.

import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';

import { toErrorResponse } from '@/lib/auth/account';
import { requireAgencyAdmin } from '@/lib/agency/auth';
import type { AgencyResetPasswordResponse } from '@/lib/agency/types';
import { isUuid } from '@/lib/agency/validate';
import { supabaseAdmin } from '@/lib/flows/admin-client';
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from '@/lib/rate-limit';

function generateTempPassword(): string {
  // "Ug!" + 12 base64url chars + digit → comfortably above any minimum,
  // mixed case, and safe to paste into a chat message.
  return `Ug!${randomBytes(9).toString('base64url').slice(0, 12)}9`;
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireAgencyAdmin();
    const limit = checkRateLimit(
      `agency-reset:${ctx.user.id}`,
      RATE_LIMITS.adminAction,
    );
    if (!limit.success) return rateLimitResponse(limit);

    const { id } = await params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const admin = supabaseAdmin();
    const { data: account, error: accountErr } = await admin
      .from('accounts')
      .select('id, owner_user_id')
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
    if (!account.owner_user_id) {
      return NextResponse.json(
        { error: 'This workspace has no owner account on record' },
        { status: 400 },
      );
    }

    const password = generateTempPassword();
    const { data: updated, error: updateErr } = await admin.auth.admin.updateUserById(
      account.owner_user_id as string,
      { password },
    );
    if (updateErr) {
      console.error('[agency] owner password reset failed:', updateErr);
      return NextResponse.json(
        { error: 'Failed to reset the owner password' },
        { status: 500 },
      );
    }

    const payload: AgencyResetPasswordResponse = {
      email: updated?.user?.email ?? null,
      password,
    };
    return NextResponse.json(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
