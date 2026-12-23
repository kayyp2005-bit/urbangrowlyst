-- ============================================================
-- 071_agency_billing.sql — agency billing & workspace access control
--
-- Adds the two tables owned by the agency (platform operator) side of
-- the shared UrbanGrowlyst deployment:
--
--   account_billing   — one row per workspace: plan, monthly fee,
--                       billing status (trial / active / suspended),
--                       paid-until date, grace days, internal notes,
--                       and suspension metadata.
--   billing_payments  — manual payment ledger (UPI / bank transfer /
--                       cash / card / Razorpay / other). Written only
--                       by the agency console through the service role.
--
-- "Overdue" is derived, not stored: a workspace is overdue while
-- now() is past `period_end` but still inside `period_end + grace_days`.
-- Past the grace window the workspace is blocked immediately (even
-- before a sweep persists `status = 'suspended'`).
--
-- Security model
--   Both tables are readable by members of the workspace so the
--   client-facing Billing page works under RLS. They are writable
--   ONLY by the service role: there are deliberately no INSERT /
--   UPDATE / DELETE policies for `authenticated`, and DML privileges
--   are revoked, so a client can never mark itself paid or lift its
--   own suspension. `record_billing_payment(...)` is a SECURITY DEFINER
--   function (EXECUTE granted to service_role only) that extends the
--   billing period, reactivates the workspace, and writes the ledger
--   row in one transaction.
--
-- Idempotent — safe to run multiple times.
-- ============================================================

-- ============================================================
-- ACCOUNT BILLING (one row per workspace)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.account_billing (
  account_id UUID PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  plan TEXT,
  monthly_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('trial', 'active', 'suspended')),
  period_end TIMESTAMPTZ,
  grace_days INTEGER NOT NULL DEFAULT 3 CHECK (grace_days BETWEEN 0 AND 60),
  notes TEXT,
  suspended_at TIMESTAMPTZ,
  suspended_reason TEXT CHECK (suspended_reason IN ('manual', 'auto_overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.account_billing IS
  'Agency-side billing state per workspace. Written by the agency console (service role); read-only for workspace members.';
COMMENT ON COLUMN public.account_billing.period_end IS
  'Paid-until instant (stored as end-of-day UTC for the chosen calendar date). NULL = no expiry (unbilled workspace).';
COMMENT ON COLUMN public.account_billing.grace_days IS
  'Days after period_end before the workspace is auto-suspended.';

CREATE INDEX IF NOT EXISTS idx_account_billing_status
  ON public.account_billing(status);
CREATE INDEX IF NOT EXISTS idx_account_billing_period_end
  ON public.account_billing(period_end);

-- ============================================================
-- BILLING PAYMENTS (manual payment ledger)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.billing_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  method TEXT NOT NULL DEFAULT 'upi'
    CHECK (method IN ('upi', 'bank_transfer', 'cash', 'card', 'razorpay', 'other')),
  reference TEXT,
  notes TEXT,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_payments_account_paid
  ON public.billing_payments(account_id, paid_at DESC);

-- ============================================================
-- RLS + GRANTS
-- ============================================================

ALTER TABLE public.account_billing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS account_billing_select ON public.account_billing;
CREATE POLICY account_billing_select ON public.account_billing
  FOR SELECT TO authenticated
  USING (public.is_account_member(account_id, 'viewer'));

DROP POLICY IF EXISTS billing_payments_select ON public.billing_payments;
CREATE POLICY billing_payments_select ON public.billing_payments
  FOR SELECT TO authenticated
  USING (public.is_account_member(account_id, 'viewer'));

-- Belt-and-braces: even though RLS already denies writes (no write
-- policies), strip DML privileges from client roles so only the
-- service role can mutate billing state.
REVOKE ALL ON TABLE public.account_billing FROM anon, authenticated;
GRANT SELECT ON TABLE public.account_billing TO authenticated;
REVOKE ALL ON TABLE public.billing_payments FROM anon, authenticated;
GRANT SELECT ON TABLE public.billing_payments TO authenticated;
GRANT ALL ON TABLE public.account_billing TO service_role;
GRANT ALL ON TABLE public.billing_payments TO service_role;

-- ============================================================
-- BACKFILL: every existing workspace starts as active / unbilled
-- (no period_end ⇒ never blocked until the agency sets a plan).
-- ============================================================

INSERT INTO public.account_billing (account_id)
SELECT id FROM public.accounts
ON CONFLICT (account_id) DO NOTHING;

-- ============================================================
-- record_billing_payment — atomic payment recording
--
-- Extends the paid-until date, reactivates the workspace (clears any
-- manual or auto suspension), and inserts the ledger row in a single
-- transaction. EXECUTE is granted to service_role only.
-- ============================================================

CREATE OR REPLACE FUNCTION public.record_billing_payment(
  p_account_id UUID,
  p_amount NUMERIC,
  p_currency TEXT,
  p_method TEXT,
  p_reference TEXT,
  p_notes TEXT,
  p_paid_at TIMESTAMPTZ,
  p_period_start TIMESTAMPTZ,
  p_period_end TIMESTAMPTZ,
  p_recorded_by UUID
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment_id UUID;
  v_currency TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.accounts WHERE id = p_account_id) THEN
    RAISE EXCEPTION 'account_not_found' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.account_billing (
    account_id, currency, status, period_end, suspended_at, suspended_reason, updated_at
  )
  VALUES (
    p_account_id, COALESCE(p_currency, 'INR'), 'active', p_period_end, NULL, NULL, NOW()
  )
  ON CONFLICT (account_id) DO UPDATE SET
    status = 'active',
    period_end = excluded.period_end,
    suspended_at = NULL,
    suspended_reason = NULL,
    updated_at = NOW();

  SELECT currency INTO v_currency
  FROM public.account_billing
  WHERE account_id = p_account_id;

  INSERT INTO public.billing_payments (
    account_id, amount, currency, method, reference, notes,
    paid_at, period_start, period_end, recorded_by
  )
  VALUES (
    p_account_id, p_amount, COALESCE(v_currency, 'INR'), p_method, p_reference, p_notes,
    COALESCE(p_paid_at, NOW()), p_period_start, p_period_end, p_recorded_by
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.record_billing_payment(
  UUID, NUMERIC, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, UUID
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_billing_payment(
  UUID, NUMERIC, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, UUID
) TO service_role;

NOTIFY pgrst, 'reload schema';
