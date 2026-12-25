import { describe, expect, it } from 'vitest';

import {
  BROADCAST_MAX_CONSECUTIVE_FAILURES,
  BROADCAST_MIN_SAMPLE_FOR_RATE,
  FAILURE_RATE_REASON,
  FAILURE_STREAK_REASON,
  initBreaker,
  recordBreaker,
  RATE_LIMIT_REASON,
} from './broadcast-guard';

describe('broadcast circuit breaker', () => {
  it('trips after 5 consecutive failures and resets the streak on success', () => {
    let state = initBreaker();
    for (let i = 0; i < 4; i++) state = recordBreaker(state, { ok: false });
    expect(state.tripped).toBe(false);
    expect(state.consecutiveFailures).toBe(4);

    state = recordBreaker(state, { ok: true });
    expect(state.consecutiveFailures).toBe(0);

    for (let i = 0; i < BROADCAST_MAX_CONSECUTIVE_FAILURES - 1; i++) {
      state = recordBreaker(state, { ok: false });
    }
    expect(state.tripped).toBe(false);
    state = recordBreaker(state, { ok: false });
    expect(state).toMatchObject({
      tripped: true,
      tripReason: FAILURE_STREAK_REASON,
      attempts: 10,
      failures: 9,
    });
  });

  it('trips immediately on a pause-worthy rate-limit error', () => {
    const state = recordBreaker(initBreaker(), {
      ok: false,
      pauseWorthy: true,
      error: 'Too many requests',
    });
    expect(state.tripped).toBe(true);
    expect(state.tripReason).toContain(RATE_LIMIT_REASON);
    expect(state.tripReason).toContain('Too many requests');
  });

  it('trips at >=10 attempts when at least half failed', () => {
    let state = initBreaker();
    // Alternate success/failure, ending with a success at attempt 10 that
    // still lands at 50% failures: must trip on the 10th attempt.
    for (let i = 0; i < 10; i++) {
      state = recordBreaker(state, { ok: i % 2 === 0 });
    }
    expect(state.attempts).toBe(BROADCAST_MIN_SAMPLE_FOR_RATE);
    expect(state.failures).toBe(5);
    expect(state.tripped).toBe(true);
    expect(state.tripReason).toBe(FAILURE_RATE_REASON);
  });

  it('does not trip below the sample size even at 50% failures', () => {
    let state = initBreaker();
    for (let i = 0; i < 8; i++) {
      state = recordBreaker(state, { ok: i % 2 === 1 });
    }
    expect(state.tripped).toBe(false);
    expect(state.failures).toBe(4);
  });

  it('stays tripped once tripped', () => {
    const tripped = recordBreaker(initBreaker(), { ok: false, pauseWorthy: true });
    expect(recordBreaker(tripped, { ok: true })).toBe(tripped);
  });
});
