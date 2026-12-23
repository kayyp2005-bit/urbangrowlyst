-- ============================================================
-- 070_ai_fallback_model.sql — optional fallback model for AI replies
--
-- The AI assistant now tries the account's primary `model` first and,
-- if that provider call fails (invalid model, rate limit, timeout,
-- upstream error), retries once with `fallback_model`. Both use the
-- same provider / base URL / API key, so this is a cheap second model
-- on the same account rather than a second provider setup.
--
-- When both calls fail, the auto-reply bot sends a pre-written answer
-- from `src/lib/ai/canned-responses.json` (matched on the customer's
-- message) instead of staying silent. See docs/ai-fallback.md.
--
-- Idempotent — safe to run multiple times.
-- ============================================================

ALTER TABLE ai_configs
  ADD COLUMN IF NOT EXISTS fallback_model text;

COMMENT ON COLUMN ai_configs.fallback_model IS
  'Optional second model ID (same provider/key). Tried when the primary model call fails.';
