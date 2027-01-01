-- ============================================================
-- 078_shared_rate_limit.sql — move API rate limiting to a shared
-- Postgres-backed fixed window so limits hold across serverless
-- instances instead of being per-process.
--
-- The API calls check_rate_limit() through the service-role key.
-- Identifiers are SHA-256 hashes of the limiter key, never raw user
-- IDs or IP addresses. The table is private: RLS is on with no
-- policies and anon/authenticated have no table privileges.
--
-- Numbered 078 — the next free slot after 077_billing_payment_lock_and_period.sql.
-- Idempotent — safe to run multiple times.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS rate_limit_buckets_reset_at_idx
  ON public.rate_limit_buckets (reset_at);

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.rate_limit_buckets FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key TEXT,
  p_limit INTEGER,
  p_window_ms INTEGER
) RETURNS TABLE (
  success BOOLEAN,
  remaining INTEGER,
  reset_ms BIGINT,
  bucket_limit INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_count INTEGER;
  v_reset_at TIMESTAMPTZ;
BEGIN
  IF p_key IS NULL OR char_length(p_key) < 1 OR char_length(p_key) > 128 THEN
    RAISE EXCEPTION 'invalid_rate_limit_key' USING ERRCODE = '22023';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 100000 THEN
    RAISE EXCEPTION 'invalid_rate_limit_limit' USING ERRCODE = '22023';
  END IF;
  IF p_window_ms IS NULL OR p_window_ms < 1000 OR p_window_ms > 86400000 THEN
    RAISE EXCEPTION 'invalid_rate_limit_window' USING ERRCODE = '22023';
  END IF;

  -- One atomic upsert: concurrent requests for the same key serialize on
  -- the primary-key row, so the count can never lose an increment.
  INSERT INTO public.rate_limit_buckets AS b (key, count, reset_at, updated_at)
  VALUES (p_key, 1, v_now + (p_window_ms * INTERVAL '1 millisecond'), v_now)
  ON CONFLICT (key) DO UPDATE
  SET count = CASE
        WHEN b.reset_at <= v_now THEN 1
        ELSE LEAST(b.count + 1, p_limit + 1)
      END,
      reset_at = CASE
        WHEN b.reset_at <= v_now THEN v_now + (p_window_ms * INTERVAL '1 millisecond')
        ELSE b.reset_at
      END,
      updated_at = v_now
  RETURNING b.count, b.reset_at INTO v_count, v_reset_at;

  -- Opportunistic cleanup keeps expired buckets from accumulating.
  IF random() < 0.005 THEN
    DELETE FROM public.rate_limit_buckets
    WHERE reset_at < v_now - INTERVAL '1 day';
  END IF;

  success := v_count <= p_limit;
  remaining := GREATEST(p_limit - v_count, 0);
  reset_ms := (EXTRACT(EPOCH FROM v_reset_at) * 1000)::BIGINT;
  bucket_limit := p_limit;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(
  TEXT, INTEGER, INTEGER
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(
  TEXT, INTEGER, INTEGER
) TO service_role;

NOTIFY pgrst, 'reload schema';
