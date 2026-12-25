export interface BreakerResult {
  ok: boolean;
  /** A Meta rate/messaging limit error that should pause immediately. */
  pauseWorthy?: boolean;
  error?: string;
}

export interface BreakerState {
  attempts: number;
  failures: number;
  consecutiveFailures: number;
  tripped: boolean;
  tripReason: string | null;
}

/** Browser wizard pacing: 5 recipients / 2 s = 150 messages/minute. */
export const BROADCAST_BATCH_SIZE = 5;
export const BROADCAST_BATCH_DELAY_MS = 2000;

/** Server fan-out pacing between individual template sends. */
export const SERVER_BROADCAST_SEND_DELAY_MS = 200;

export const BROADCAST_MAX_CONSECUTIVE_FAILURES = 5;
export const BROADCAST_MIN_SAMPLE_FOR_RATE = 10;
export const BROADCAST_MAX_FAILURE_RATE = 0.5;

export const FAILURE_STREAK_REASON =
  'Several messages in a row failed. Bulk sending was paused to protect your WhatsApp number.';
export const FAILURE_RATE_REASON =
  'Half or more of recent messages failed. Bulk sending was paused to protect your WhatsApp number.';
export const RATE_LIMIT_REASON =
  'Meta reported a rate or messaging limit. Bulk sending was paused temporarily to protect your WhatsApp number.';

export function initBreaker(): BreakerState {
  return {
    attempts: 0,
    failures: 0,
    consecutiveFailures: 0,
    tripped: false,
    tripReason: null,
  };
}

export function tripBreaker(state: BreakerState, reason: string): BreakerState {
  if (state.tripped) return state;
  return { ...state, tripped: true, tripReason: reason };
}

/**
 * Record one send outcome. Trips on the first pause-worthy limit error, on
 * 5 consecutive failures, or when at least half of >=10 attempts failed.
 */
export function recordBreaker(
  state: BreakerState,
  result: BreakerResult
): BreakerState {
  if (state.tripped) return state;

  const attempts = state.attempts + 1;
  const failures = state.failures + (result.ok ? 0 : 1);
  const consecutiveFailures = result.ok ? 0 : state.consecutiveFailures + 1;
  let tripped = false;
  let tripReason: string | null = null;

  if (!result.ok && result.pauseWorthy) {
    tripped = true;
    tripReason = result.error
      ? `${RATE_LIMIT_REASON} (${result.error})`
      : RATE_LIMIT_REASON;
  } else if (
    !result.ok &&
    consecutiveFailures >= BROADCAST_MAX_CONSECUTIVE_FAILURES
  ) {
    tripped = true;
    tripReason = FAILURE_STREAK_REASON;
  } else if (
    attempts >= BROADCAST_MIN_SAMPLE_FOR_RATE &&
    failures / attempts >= BROADCAST_MAX_FAILURE_RATE
  ) {
    tripped = true;
    tripReason = FAILURE_RATE_REASON;
  }

  return {
    attempts,
    failures,
    consecutiveFailures,
    tripped,
    tripReason,
  };
}

export function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}
