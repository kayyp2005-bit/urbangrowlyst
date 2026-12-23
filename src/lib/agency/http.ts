// ============================================================
// Route-level suspension helper.
//
// Returns a ready-to-return 403 JSON response when the workspace is
// blocked, or null when the route may proceed. Keeps every gated
// route to one line without duplicating the error envelope.
// ============================================================

import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';

import { isAccountBlocked } from './billing';
import {
  ACCOUNT_SUSPENDED_CODE,
  ACCOUNT_SUSPENDED_MESSAGE,
} from './constants';

export async function suspendedResponse(
  db: SupabaseClient,
  accountId: string,
): Promise<NextResponse | null> {
  if (!(await isAccountBlocked(db, accountId))) return null;
  return NextResponse.json(
    { error: ACCOUNT_SUSPENDED_MESSAGE, code: ACCOUNT_SUSPENDED_CODE },
    { status: 403 },
  );
}
