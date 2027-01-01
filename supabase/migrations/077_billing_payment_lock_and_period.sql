-- ============================================================
-- 077_billing_payment_lock_and_period.sql — make concurrent
-- payments extend the paid-until date exactly once each.
--
-- Previously the payments API route computed the new period_end in
-- application code from an unlocked read. Two concurrent payments
-- could both read the same old period_end and both write the same
-- extended date, losing one payment's month.
--
-- This migration:
--   1. Locks the workspace's account_billing row (FOR UPDATE) before
--      reading period_end.
--   2. Computes the default period_start / period_end inside that
--      locked transaction from p_months.
--   3. Keeps an explicit p_period_end override for callers that pick
--      a specific paid-until date.
--
-- Numbered 077 to leave 076 free for the pending billing migration.
-- Idempotent — safe to run multiple times.
-- ============================================================

DROP FUNCTION IF EXISTS public.record_billing_payment(
  UUID, NUMERIC, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, UUID
);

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
  p_months INTEGER,
  p_recorded_by UUID
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment_id UUID;
  v_billing public.account_billing%ROWTYPE;
  v_now TIMESTAMPTZ := NOW();
  v_months INTEGER := COALESCE(p_months, 1);
  v_base TIMESTAMPTZ;
  v_period_start TIMESTAMPTZ;
  v_period_end TIMESTAMPTZ;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.accounts WHERE id = p_account_id) THEN
    RAISE EXCEPTION 'account_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF v_months < 1 OR v_months > 36 THEN
    RAISE EXCEPTION 'months_out_of_range' USING ERRCODE = '22023';
  END IF;

  -- Ensure the billing row exists, then lock it. A concurrent payment
  -- waits here and reads the period_end written by the previous one.
  INSERT INTO public.account_billing (account_id, currency, status)
  VALUES (p_account_id, COALESCE(p_currency, 'INR'), 'active')
  ON CONFLICT (account_id) DO NOTHING;

  SELECT * INTO v_billing
  FROM public.account_billing
  WHERE account_id = p_account_id
  FOR UPDATE;

  v_base := CASE
    WHEN v_billing.period_end IS NOT NULL AND v_billing.period_end > v_now
      THEN v_billing.period_end
    ELSE v_now
  END;

  v_period_start := COALESCE(p_period_start, v_base);

  IF p_period_end IS NOT NULL THEN
    v_period_end := p_period_end;
  ELSE
    -- Calendar-month addition in UTC, matching addMonths() in billing.ts
    -- (including clamping Jan 31 + 1 month to Feb 28/29).
    v_period_end :=
      ((v_base AT TIME ZONE 'UTC') + make_interval(months => v_months))
      AT TIME ZONE 'UTC';
  END IF;

  IF v_period_end <= v_now THEN
    RAISE EXCEPTION 'period_end_must_be_future' USING ERRCODE = '22023';
  END IF;

  UPDATE public.account_billing
  SET status = 'active',
      period_end = v_period_end,
      suspended_at = NULL,
      suspended_reason = NULL,
      updated_at = v_now
  WHERE account_id = p_account_id;

  INSERT INTO public.billing_payments (
    account_id, amount, currency, method, reference, notes,
    paid_at, period_start, period_end, recorded_by
  )
  VALUES (
    p_account_id, p_amount, COALESCE(v_billing.currency, 'INR'), p_method,
    p_reference, p_notes, COALESCE(p_paid_at, v_now), v_period_start,
    v_period_end, p_recorded_by
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.record_billing_payment(
  UUID, NUMERIC, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER, UUID
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_billing_payment(
  UUID, NUMERIC, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER, UUID
) TO service_role;

NOTIFY pgrst, 'reload schema';
