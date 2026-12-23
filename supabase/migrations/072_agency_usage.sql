-- ============================================================
-- 072_agency_usage.sql — per-workspace usage counters
--
-- The Agency Console lists every client workspace with a compact
-- usage summary (members, contacts, conversations, messages in the
-- last 30 days). Doing that with one HEAD count per metric per
-- workspace is O(3 × clients) round trips; this function computes
-- the whole table in one query and is callable with an optional
-- account filter for the detail page.
--
-- Service-role only: it reads across every tenant, so client roles
-- must never be able to execute it.
--
-- Idempotent — safe to run multiple times.
-- ============================================================

CREATE OR REPLACE FUNCTION public.agency_account_usage(
  p_account_id UUID DEFAULT NULL
)
RETURNS TABLE (
  account_id UUID,
  members BIGINT,
  contacts BIGINT,
  conversations BIGINT,
  messages_30d BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    (SELECT COUNT(*) FROM public.profiles p WHERE p.account_id = a.id),
    (SELECT COUNT(*) FROM public.contacts c WHERE c.account_id = a.id),
    (SELECT COUNT(*) FROM public.conversations cv WHERE cv.account_id = a.id),
    (
      SELECT COUNT(*) FROM public.messages m
      JOIN public.conversations mc ON mc.id = m.conversation_id
      WHERE mc.account_id = a.id
        AND m.created_at >= NOW() - INTERVAL '30 days'
    )
  FROM public.accounts a
  WHERE p_account_id IS NULL OR a.id = p_account_id;
$$;

REVOKE ALL ON FUNCTION public.agency_account_usage(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.agency_account_usage(UUID) TO service_role;

NOTIFY pgrst, 'reload schema';
