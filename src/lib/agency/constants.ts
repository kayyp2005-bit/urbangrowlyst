// ============================================================
// Shared agency copy. Server-side error strings live here (the
// codebase keeps most transport errors in English literals); the
// client-facing banner and Billing page read their copy from the
// i18n catalogues under the `Billing` namespace.
// ============================================================

export const ACCOUNT_SUSPENDED_MESSAGE =
  'This workspace is suspended because of unpaid dues. Clear the balance in Billing to resume sending messages.';

export const ACCOUNT_OVERDUE_MESSAGE =
  'This workspace is past its billing date. Sending still works during the grace period.';

/** Stable machine code used by send/broadcast errors + API responses. */
export const ACCOUNT_SUSPENDED_CODE = 'account_suspended';
