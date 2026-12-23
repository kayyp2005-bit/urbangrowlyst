// ============================================================
// Outbound send guard.
//
// One check used by every path that puts a message on a customer's
// phone (manual send, public API, broadcasts, flows, automations,
// AI replies). Suspension is enforced on read — a cron sweep having
// run is never a precondition for blocking.
// ============================================================

import type { SupabaseClient } from '@supabase/supabase-js';

import { isAccountBlocked } from './billing';
import {
  ACCOUNT_SUSPENDED_CODE,
  ACCOUNT_SUSPENDED_MESSAGE,
} from './constants';

export class AccountSuspendedError extends Error {
  readonly code = ACCOUNT_SUSPENDED_CODE;
  readonly status = 403 as const;

  constructor(message: string = ACCOUNT_SUSPENDED_MESSAGE) {
    super(message);
    this.name = 'AccountSuspendedError';
  }
}

/**
 * Throw {@link AccountSuspendedError} when the workspace is blocked.
 * Billing lookups fail open, so a missing row or DB hiccup never
 * stops a paying client's messages.
 */
export async function assertAccountCanSend(
  db: SupabaseClient,
  accountId: string,
  now: Date = new Date(),
): Promise<void> {
  if (await isAccountBlocked(db, accountId, now)) {
    throw new AccountSuspendedError();
  }
}
