// GET /api/agency/me — visibility probe for the sidebar link.
// Returns 200 with `{ isAgencyAdmin: false }` for signed-out callers
// so the shell never logs a spurious 401 on first paint.

import { NextResponse } from 'next/server';

import { getSessionUser } from '@/lib/auth/session-user';
import { isAgencyAdminEmail } from '@/lib/agency/allowlist';
import type { AgencyMeResponse } from '@/lib/agency/types';

export async function GET() {
  const session = await getSessionUser();
  const payload: AgencyMeResponse = {
    isAgencyAdmin:
      session.ok && isAgencyAdminEmail(session.user.email ?? ''),
  };
  return NextResponse.json(payload);
}
