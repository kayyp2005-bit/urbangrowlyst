// ============================================================
// Agency admin auth — server-only.
//
// `requireAgencyAdmin` is deliberately independent of workspace
// roles: it authenticates the Supabase session and then checks the
// caller's email against `AGENCY_ADMIN_EMAILS`. A client workspace
// owner has `account_role = 'owner'` but must still get a 403 here.
// ============================================================

import type { SupabaseClient, User } from '@supabase/supabase-js';

import {
  ForbiddenError,
  UnauthorizedError,
} from '@/lib/auth/account';
import { getSessionUser } from '@/lib/auth/session-user';
import { isAgencyAdminEmail } from './allowlist';

export interface AgencyAdminContext {
  /** SSR client scoped to the agency admin (RLS applies). */
  supabase: SupabaseClient;
  user: User;
  email: string;
}

export const AGENCY_FORBIDDEN_MESSAGE =
  'Agency console is restricted to agency administrators.';

/**
 * Resolve the caller and require agency-admin membership.
 * Throws `UnauthorizedError` (401) or `ForbiddenError` (403).
 */
export async function requireAgencyAdmin(): Promise<AgencyAdminContext> {
  const session = await getSessionUser();
  if (!session.ok) throw new UnauthorizedError();

  const email = session.user.email ?? '';
  if (!isAgencyAdminEmail(email)) {
    throw new ForbiddenError(AGENCY_FORBIDDEN_MESSAGE);
  }

  return { supabase: session.supabase, user: session.user, email };
}
