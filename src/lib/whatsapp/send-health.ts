import type { SupabaseClient } from '@supabase/supabase-js';

import { getPhoneNumberHealth } from '@/lib/whatsapp/meta-api';
import {
  parseQualityRating,
  type QualityRating,
} from '@/lib/whatsapp/phone-health';

export const SEND_PAUSED_CODE = 'sending_paused';
export const SEND_PAUSED_MESSAGE =
  'Sending is paused to protect your WhatsApp number. Resolve the health or limit issue before sending again.';

export const HEALTH_FRESHNESS_MS = 5 * 60 * 1000;
export const RATE_LIMIT_PAUSE_MS = 30 * 60 * 1000;

export const QUALITY_RED_REASON =
  "Phone number quality is RED. Sending is paused until Meta's quality rating recovers to GREEN or YELLOW.";
export const DISCONNECTED_REASON =
  'WhatsApp is disconnected. Reconnect it in Settings before sending.';

export type PauseCode =
  | 'quality_red'
  | 'disconnected'
  | 'rate_limit'
  | 'failure_streak';

export interface SendingHealthSnapshot {
  health_state?: string | null;
  health_quality?: string | null;
  health_checked_at?: string | null;
  sending_paused_at?: string | null;
  sending_paused_until?: string | null;
  sending_pause_code?: string | null;
  sending_pause_reason?: string | null;
}

export type SendHealthGate =
  | { allowed: true }
  | { allowed: false; code: typeof SEND_PAUSED_CODE; reason: string };

export interface SendingHealthConfig extends SendingHealthSnapshot {
  phone_number_id?: string | null;
}

function isPauseActive(
  snapshot: SendingHealthSnapshot,
  now: Date
): boolean {
  if (!snapshot.sending_paused_at) return false;
  if (!snapshot.sending_paused_until) return true;
  const until = Date.parse(snapshot.sending_paused_until);
  return Number.isNaN(until) || until > now.getTime();
}

/**
 * Decide whether bulk/server sending is currently allowed from a persisted
 * health + pause snapshot.
 */
export function evaluateSendingHealth(
  snapshot: SendingHealthSnapshot,
  now: Date = new Date()
): SendHealthGate {
  if (isPauseActive(snapshot, now)) {
    return {
      allowed: false,
      code: SEND_PAUSED_CODE,
      reason: snapshot.sending_pause_reason || SEND_PAUSED_MESSAGE,
    };
  }
  if (snapshot.health_state === 'disconnected') {
    return {
      allowed: false,
      code: SEND_PAUSED_CODE,
      reason: snapshot.sending_pause_reason || DISCONNECTED_REASON,
    };
  }
  if (snapshot.health_quality === 'RED') {
    // An expired timed pause (rate limit / failure streak) leaves its old
    // reason in the row — surface the actual RED-quality cause instead of
    // that stale text.
    const reason =
      snapshot.sending_pause_code === 'quality_red' &&
      snapshot.sending_pause_reason
        ? snapshot.sending_pause_reason
        : QUALITY_RED_REASON;
    return {
      allowed: false,
      code: SEND_PAUSED_CODE,
      reason,
    };
  }
  return { allowed: true };
}

const RATE_LIMIT_CODES = new Set([
  4, 17, 32, 613, 80007, 130429, 131048, 131056,
]);

/** Classify Meta rate/messaging-limit errors from MetaApiError or plain text. */
export function isRateLimitError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object') {
    const e = err as {
      code?: unknown;
      httpStatus?: unknown;
      message?: unknown;
      details?: unknown;
    };
    if (typeof e.code === 'number' && RATE_LIMIT_CODES.has(e.code)) {
      return true;
    }
    if (e.httpStatus === 429) return true;
    const text = [e.message, e.details]
      .filter((v): v is string => typeof v === 'string')
      .join(' ');
    return /rate.?limit|too many (requests|messages)|messaging limit/i.test(
      text
    );
  }
  return /rate.?limit|too many (requests|messages)|messaging limit|\b429\b/i.test(
    String(err)
  );
}

export const SENDING_HEALTH_SELECT =
  'health_state, health_quality, health_checked_at, sending_paused_at, sending_paused_until, sending_pause_code, sending_pause_reason';

export async function loadStoredSendingHealthGate(
  db: SupabaseClient,
  accountId: string,
  now: Date = new Date()
): Promise<SendHealthGate> {
  const { data, error } = await db
    .from('whatsapp_config')
    .select(SENDING_HEALTH_SELECT)
    .eq('account_id', accountId)
    .maybeSingle();
  if (error) {
    console.warn('[send-health] stored health lookup failed:', error.message);
    return { allowed: true };
  }
  if (!data) return { allowed: true };
  return evaluateSendingHealth(data as SendingHealthSnapshot, now);
}

export function pausePatch(
  code: PauseCode,
  reason: string,
  now: Date = new Date(),
  pauseMs: number | null = null
): Record<string, unknown> {
  const until =
    pauseMs === null ? null : new Date(now.getTime() + pauseMs).toISOString();
  return {
    sending_paused_at: now.toISOString(),
    sending_paused_until: until,
    sending_pause_code: code,
    sending_pause_reason: reason,
  };
}

export interface DeriveHealthPauseInput {
  healthState?: string | null;
  quality?: string | null;
  currentPauseCode?: string | null;
  currentPauseUntil?: string | null;
  now?: Date;
}

function isTimedPauseActive(
  code: string | null | undefined,
  until: string | null | undefined,
  now: Date
): boolean {
  if (!code) return false;
  if (!until) return true;
  const at = Date.parse(until);
  return Number.isNaN(at) || at > now.getTime();
}

/**
 * Decide whether a live connected health check should change the stored
 * pause state:
 * - RED quality sets an indefinite `quality_red` pause (unless another
 *   pause like a rate-limit hold is already active, or quality_red is set).
 * - GREEN/YELLOW clears only a `quality_red` pause; rate-limit,
 *   failure-streak and disconnected pauses keep their own lifecycle.
 * Returns the patch to persist, or null when nothing should change.
 */
export function deriveHealthPauseUpdate(
  input: DeriveHealthPauseInput
): Record<string, unknown> | null {
  const now = input.now ?? new Date();
  if (input.healthState !== 'connected') return null;
  const quality = parseQualityRating(input.quality);
  const currentCode = input.currentPauseCode ?? null;

  if (quality === 'RED') {
    if (currentCode === 'quality_red') return null;
    if (isTimedPauseActive(currentCode, input.currentPauseUntil, now)) {
      return null;
    }
    return pausePatch('quality_red', QUALITY_RED_REASON, now);
  }

  if (currentCode === 'quality_red') {
    return {
      sending_paused_at: null,
      sending_paused_until: null,
      sending_pause_code: null,
      sending_pause_reason: null,
    };
  }

  return null;
}

/**
 * Pure health-snapshot update: refresh snapshot from a live Meta success and
 * auto-pause on RED / recover a quality pause on GREEN or YELLOW. Rate-limit
 * and failure-streak pauses are left for their own cooldown to expire.
 */
export function buildHealthSnapshotUpdate(
  qualityRaw: string | null | undefined,
  current: SendingHealthSnapshot,
  now: Date = new Date()
): { patch: Record<string, unknown>; snapshot: SendingHealthSnapshot } {
  const nowIso = now.toISOString();
  const quality: QualityRating = parseQualityRating(qualityRaw);
  const patch: Record<string, unknown> = {
    health_state: 'connected',
    health_quality: quality,
    health_checked_at: nowIso,
  };
  const snapshot: SendingHealthSnapshot = {
    ...current,
    health_state: 'connected',
    health_quality: quality,
    health_checked_at: nowIso,
  };

  const activePause = isPauseActive(current, now);
  if (
    quality === 'RED' &&
    (!activePause || current.sending_pause_code === 'quality_red')
  ) {
    Object.assign(patch, pausePatch('quality_red', QUALITY_RED_REASON, now));
    Object.assign(snapshot, patch);
  } else if (
    (quality === 'GREEN' || quality === 'YELLOW') &&
    current.sending_pause_code === 'quality_red'
  ) {
    Object.assign(patch, {
      sending_paused_at: null,
      sending_paused_until: null,
      sending_pause_code: null,
      sending_pause_reason: null,
    });
    Object.assign(snapshot, {
      sending_paused_at: null,
      sending_paused_until: null,
      sending_pause_code: null,
      sending_pause_reason: null,
    });
  }

  return { patch, snapshot };
}

export async function writeSendingHealthPatch(
  db: SupabaseClient,
  accountId: string,
  patch: Record<string, unknown>
): Promise<void> {
  const { error } = await db
    .from('whatsapp_config')
    .update(patch)
    .eq('account_id', accountId);
  if (error) {
    console.error(
      '[send-health] failed to persist health snapshot:',
      error.message
    );
  }
}

/** Persist a timed bulk-send pause. Used for rate limits / failure streaks. */
export async function pauseSending(
  db: SupabaseClient,
  accountId: string,
  code: Extract<PauseCode, 'rate_limit' | 'failure_streak'>,
  reason: string,
  now: Date = new Date(),
  pauseMs: number = RATE_LIMIT_PAUSE_MS
): Promise<void> {
  await writeSendingHealthPatch(
    db,
    accountId,
    pausePatch(code, reason, now, pauseMs)
  );
}

export async function pauseForRateLimit(
  db: SupabaseClient,
  accountId: string,
  reason: string,
  now: Date = new Date()
): Promise<void> {
  await pauseSending(db, accountId, 'rate_limit', reason, now);
}

/** Persist a pause that lasts until a health signal recovers. */
export async function pauseForHealth(
  db: SupabaseClient,
  accountId: string,
  code: Extract<PauseCode, 'quality_red' | 'disconnected'>,
  reason: string,
  now: Date = new Date()
): Promise<void> {
  await writeSendingHealthPatch(
    db,
    accountId,
    pausePatch(code, reason, now, null)
  );
}

export interface RefreshSendingHealthArgs {
  db: SupabaseClient;
  accountId: string;
  config: SendingHealthConfig;
  accessToken: string;
  now?: Date;
  freshnessMs?: number;
  fetchHealth?: typeof getPhoneNumberHealth;
}

/**
 * Ensure the health snapshot is fresh (at most 5 minutes old) via Meta, then
 * return the send gate. A Meta lookup failure falls back to the stored
 * snapshot and never throws into the send path.
 */
export async function refreshSendingHealth(
  args: RefreshSendingHealthArgs
): Promise<SendHealthGate> {
  const {
    db,
    accountId,
    config,
    accessToken,
    now = new Date(),
    freshnessMs = HEALTH_FRESHNESS_MS,
    fetchHealth = getPhoneNumberHealth,
  } = args;

  const checkedAt = config.health_checked_at
    ? Date.parse(config.health_checked_at)
    : NaN;
  const isFresh =
    Number.isFinite(checkedAt) &&
    now.getTime() - checkedAt < freshnessMs &&
    config.health_state != null;

  if (isFresh) return evaluateSendingHealth(config, now);

  if (!config.phone_number_id || !accessToken) {
    return evaluateSendingHealth(config, now);
  }

  try {
    const info = await fetchHealth({
      phoneNumberId: config.phone_number_id,
      accessToken,
    });
    const { patch, snapshot } = buildHealthSnapshotUpdate(
      info.quality_rating,
      config,
      now
    );
    await writeSendingHealthPatch(db, accountId, patch);
    return evaluateSendingHealth(snapshot, now);
  } catch (err) {
    console.warn(
      '[send-health] live phone health lookup failed; using stored snapshot:',
      err instanceof Error ? err.message : err
    );
    return evaluateSendingHealth(config, now);
  }
}
