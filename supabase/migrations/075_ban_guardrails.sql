-- ============================================================
-- 075_ban_guardrails.sql
--
-- Ban-prevention guardrails for WhatsApp sending:
--   1. Per-contact consent tracking (explicit opt-in, opt-out, DNC).
--   2. Persisted phone health snapshot + automatic bulk-send pause
--      state on whatsapp_config.
--
-- Idempotent - safe to run multiple times.
-- ============================================================

ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS opt_in_status TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS do_not_contact BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS opt_in_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS opt_out_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'contacts_opt_in_status_check'
      AND conrelid = 'public.contacts'::regclass
  ) THEN
    ALTER TABLE public.contacts
      ADD CONSTRAINT contacts_opt_in_status_check
      CHECK (opt_in_status IN ('unknown', 'opted_in', 'opted_out'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'contacts_opted_out_is_dnc_check'
      AND conrelid = 'public.contacts'::regclass
  ) THEN
    ALTER TABLE public.contacts
      ADD CONSTRAINT contacts_opted_out_is_dnc_check
      CHECK (opt_in_status <> 'opted_out' OR do_not_contact = true);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_contacts_broadcast_eligible
  ON public.contacts (account_id)
  WHERE opt_in_status = 'opted_in' AND do_not_contact = false;

ALTER TABLE public.whatsapp_config
  ADD COLUMN IF NOT EXISTS health_state TEXT,
  ADD COLUMN IF NOT EXISTS health_quality TEXT,
  ADD COLUMN IF NOT EXISTS health_checked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sending_paused_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sending_paused_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sending_pause_code TEXT,
  ADD COLUMN IF NOT EXISTS sending_pause_reason TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'whatsapp_config_health_quality_check'
      AND conrelid = 'public.whatsapp_config'::regclass
  ) THEN
    ALTER TABLE public.whatsapp_config
      ADD CONSTRAINT whatsapp_config_health_quality_check
      CHECK (health_quality IS NULL OR health_quality IN ('GREEN', 'YELLOW', 'RED', 'UNKNOWN'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'whatsapp_config_health_state_check'
      AND conrelid = 'public.whatsapp_config'::regclass
  ) THEN
    ALTER TABLE public.whatsapp_config
      ADD CONSTRAINT whatsapp_config_health_state_check
      CHECK (health_state IS NULL OR health_state IN ('connected', 'disconnected', 'unavailable'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'whatsapp_config_sending_pause_code_check'
      AND conrelid = 'public.whatsapp_config'::regclass
  ) THEN
    ALTER TABLE public.whatsapp_config
      ADD CONSTRAINT whatsapp_config_sending_pause_code_check
      CHECK (
        sending_pause_code IS NULL OR
        sending_pause_code IN ('quality_red', 'disconnected', 'rate_limit', 'failure_streak')
      );
  END IF;
END $$;

-- Members may read contacts (including these new columns via the existing
-- table-level SELECT grant) and agent+ members may update them under the
-- existing account-scoped RLS policies. whatsapp_config writes stay
-- service-role only (migration 067); adding columns does not widen UPDATE.

NOTIFY pgrst, 'reload schema';
