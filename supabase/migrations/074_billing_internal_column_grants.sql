-- ============================================================
-- 074_billing_internal_column_grants.sql — restrict member reads of
-- internal agency-only billing metadata.
--
-- 071_agency_billing.sql granted table-wide SELECT on account_billing
-- and billing_payments to `authenticated`, so any workspace member
-- could read the internal agency columns directly through PostgREST:
--
--   account_billing.notes
--   billing_payments.notes
--   billing_payments.recorded_by
--
-- The client-facing /api/billing route already minimized its payload,
-- but RLS only filters rows, not columns. Replace the table-level
-- grant with explicit column-level grants that omit those internal
-- fields. The service role (agency console + payment RPC) keeps full
-- access; member-facing code (getAccountBillingState and /api/billing)
-- now selects only the granted columns.
--
-- Idempotent — safe to run multiple times.
-- ============================================================

REVOKE SELECT ON TABLE public.account_billing FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON TABLE public.billing_payments FROM PUBLIC, anon, authenticated;
-- Strip any legacy column-level SELECT grants on the internal fields
-- (no-op on a fresh install, protective on an existing project).
REVOKE SELECT (notes) ON TABLE public.account_billing FROM PUBLIC, anon, authenticated;
REVOKE SELECT (notes, recorded_by) ON TABLE public.billing_payments FROM PUBLIC, anon, authenticated;

-- Workspace members can still read their own billing state and public
-- payment history under the existing RLS SELECT policies.
GRANT SELECT (
  account_id,
  plan,
  monthly_fee,
  currency,
  status,
  period_end,
  grace_days,
  suspended_at,
  suspended_reason,
  created_at,
  updated_at
) ON TABLE public.account_billing TO authenticated;

GRANT SELECT (
  id,
  account_id,
  amount,
  currency,
  method,
  reference,
  paid_at,
  period_start,
  period_end,
  created_at
) ON TABLE public.billing_payments TO authenticated;

-- Belt-and-braces: only the service role may mutate billing state, and
-- it retains full column access for the agency console and RPC.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.account_billing FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.billing_payments FROM anon, authenticated;
GRANT ALL ON TABLE public.account_billing TO service_role;
GRANT ALL ON TABLE public.billing_payments TO service_role;

NOTIFY pgrst, 'reload schema';
