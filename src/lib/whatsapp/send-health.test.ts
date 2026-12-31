import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  buildHealthSnapshotUpdate,
  deriveHealthPauseUpdate,
  evaluateSendingHealth,
  HEALTH_FRESHNESS_MS,
  isRateLimitError,
  loadStoredSendingHealthGate,
  pauseForRateLimit,
  QUALITY_RED_REASON,
  refreshSendingHealth,
  RATE_LIMIT_PAUSE_MS,
} from './send-health';

describe('evaluateSendingHealth', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');

  it('allows a healthy or yellow snapshot', () => {
    expect(evaluateSendingHealth({ health_state: 'connected', health_quality: 'GREEN' }, now)).toEqual({ allowed: true });
    expect(evaluateSendingHealth({ health_state: 'connected', health_quality: 'YELLOW' }, now)).toEqual({ allowed: true });
    expect(evaluateSendingHealth({}, now)).toEqual({ allowed: true });
  });

  it('blocks an active pause with its stored reason', () => {
    const gate = evaluateSendingHealth(
      {
        sending_paused_at: '2026-12-25T11:00:00.000Z',
        sending_paused_until: '2026-12-25T12:30:00.000Z',
        sending_pause_reason: 'rate limited',
      },
      now
    );
    expect(gate).toMatchObject({ allowed: false, code: 'sending_paused', reason: 'rate limited' });
  });

  it('ignores an expired timed pause unless health is still bad', () => {
    expect(
      evaluateSendingHealth(
        {
          sending_paused_at: '2026-12-25T10:00:00.000Z',
          sending_paused_until: '2026-12-25T11:00:00.000Z',
          health_state: 'connected',
          health_quality: 'GREEN',
        },
        now
      )
    ).toEqual({ allowed: true });
  });

  it('blocks disconnected and RED quality snapshots', () => {
    expect(evaluateSendingHealth({ health_state: 'disconnected' }, now)).toMatchObject({ allowed: false });
    expect(evaluateSendingHealth({ health_state: 'connected', health_quality: 'RED' }, now)).toMatchObject({
      allowed: false,
      reason: QUALITY_RED_REASON,
    });
  });

  it('reports the RED-quality reason once a timed pause has expired', () => {
    const gate = evaluateSendingHealth(
      {
        health_state: 'connected',
        health_quality: 'RED',
        sending_paused_at: '2026-12-25T10:00:00.000Z',
        sending_paused_until: '2026-12-25T11:00:00.000Z',
        sending_pause_code: 'rate_limit',
        sending_pause_reason: 'rate limited',
      },
      now
    );
    expect(gate).toEqual({
      allowed: false,
      code: 'sending_paused',
      reason: QUALITY_RED_REASON,
    });
  });
});

describe('isRateLimitError', () => {
  it('recognises Meta rate-limit codes, HTTP 429, and plain-text limits', () => {
    expect(isRateLimitError({ code: 130429, message: 'x' })).toBe(true);
    expect(isRateLimitError({ code: 131056, message: 'x' })).toBe(true);
    expect(isRateLimitError({ httpStatus: 429, message: 'x' })).toBe(true);
    expect(isRateLimitError(new Error('Too many requests'))).toBe(true);
    expect(isRateLimitError('(#80007) Rate limit hit')).toBe(true);
  });

  it('does not treat ordinary template errors as limits', () => {
    expect(isRateLimitError({ code: 132000, message: 'Number of parameters does not match' })).toBe(false);
    expect(isRateLimitError(new Error('Invalid parameter'))).toBe(false);
    expect(isRateLimitError(null)).toBe(false);
  });

  it('does not treat a content spam rejection as a rate limit', () => {
    expect(
      isRateLimitError({ code: 100, message: 'Message content was flagged as spam' })
    ).toBe(false);
    expect(isRateLimitError(new Error('Spam content rejected'))).toBe(false);
  });

  it('still recognises spam rate-limit errors', () => {
    expect(isRateLimitError({ code: 131048, message: 'Spam rate limit hit' })).toBe(true);
    expect(isRateLimitError(new Error('(#131048) Spam rate limit hit'))).toBe(true);
  });
});

describe('buildHealthSnapshotUpdate', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');

  it('auto-pauses on RED quality', () => {
    const { patch, snapshot } = buildHealthSnapshotUpdate('RED', {}, now);
    expect(patch).toMatchObject({
      health_state: 'connected',
      health_quality: 'RED',
      sending_pause_code: 'quality_red',
      sending_pause_reason: QUALITY_RED_REASON,
      sending_paused_until: null,
    });
    expect(evaluateSendingHealth(snapshot, now)).toMatchObject({ allowed: false });
  });

  it('clears a quality pause when quality recovers to GREEN or YELLOW', () => {
    for (const quality of ['GREEN', 'YELLOW']) {
      const { patch } = buildHealthSnapshotUpdate(
        quality,
        {
          health_quality: 'RED',
          sending_paused_at: '2026-12-25T11:00:00.000Z',
          sending_pause_code: 'quality_red',
          sending_pause_reason: QUALITY_RED_REASON,
        },
        now
      );
      expect(patch).toMatchObject({
        health_quality: quality,
        sending_paused_at: null,
        sending_pause_code: null,
        sending_pause_reason: null,
      });
    }
  });

  it('does not clear a rate-limit pause just because quality is green', () => {
    const { patch } = buildHealthSnapshotUpdate(
      'GREEN',
      {
        sending_paused_at: '2026-12-25T11:50:00.000Z',
        sending_paused_until: '2026-12-25T12:20:00.000Z',
        sending_pause_code: 'rate_limit',
        sending_pause_reason: 'rate limit',
      },
      now
    );
    expect(patch.sending_pause_code).toBeUndefined();
    expect(patch.sending_paused_at).toBeUndefined();
  });

  it('does not overwrite an active rate-limit pause with a quality pause', () => {
    const { patch } = buildHealthSnapshotUpdate(
      'RED',
      {
        sending_paused_at: '2026-12-25T11:50:00.000Z',
        sending_paused_until: '2026-12-25T12:20:00.000Z',
        sending_pause_code: 'rate_limit',
      },
      now
    );
    expect(patch.sending_pause_code).toBeUndefined();
    expect(patch.health_quality).toBe('RED');
  });
});

function makeUpdateDb() {
  const updates: Array<{ patch: Record<string, unknown>; eq: Array<[string, unknown]> }> = [];
  const db = {
    from: vi.fn((table: string) => {
      expect(table).toBe('whatsapp_config');
      return {
        update: vi.fn((patch: Record<string, unknown>) => ({
          eq: vi.fn(async (col: string, val: unknown) => {
            updates.push({ patch, eq: [[col, val]] });
            return { error: null };
          }),
        })),
      };
    }),
  } as unknown as SupabaseClient;
  return { db, updates };
}

describe('refreshSendingHealth', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');

  it('uses a fresh snapshot without calling Meta', async () => {
    const fetchHealth = vi.fn();
    const gate = await refreshSendingHealth({
      db: {} as SupabaseClient,
      accountId: 'acc',
      config: {
        phone_number_id: 'pn',
        health_state: 'connected',
        health_quality: 'GREEN',
        health_checked_at: new Date(now.getTime() - 60_000).toISOString(),
      },
      accessToken: 'tok',
      now,
      fetchHealth,
    });
    expect(gate).toEqual({ allowed: true });
    expect(fetchHealth).not.toHaveBeenCalled();
  });

  it('refreshes a stale snapshot, persists it, and blocks RED', async () => {
    const { db, updates } = makeUpdateDb();
    const fetchHealth = vi.fn(async () => ({
      id: 'pn',
      quality_rating: 'RED',
    }));
    const gate = await refreshSendingHealth({
      db,
      accountId: 'acc',
      config: {
        phone_number_id: 'pn',
        health_state: 'connected',
        health_quality: 'GREEN',
        health_checked_at: new Date(now.getTime() - HEALTH_FRESHNESS_MS - 1000).toISOString(),
      },
      accessToken: 'tok',
      now,
      fetchHealth,
    });
    expect(fetchHealth).toHaveBeenCalledWith({ phoneNumberId: 'pn', accessToken: 'tok' });
    expect(updates[0].patch).toMatchObject({
      health_quality: 'RED',
      sending_pause_code: 'quality_red',
    });
    expect(gate).toMatchObject({ allowed: false, code: 'sending_paused' });
  });

  it('falls back to the stored snapshot when the live lookup fails', async () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const gate = await refreshSendingHealth({
      db: {} as SupabaseClient,
      accountId: 'acc',
      config: { phone_number_id: 'pn', health_state: 'connected', health_quality: 'YELLOW' },
      accessToken: 'tok',
      now,
      fetchHealth: vi.fn(async () => {
        throw new Error('Meta down');
      }),
    });
    expect(gate).toEqual({ allowed: true });
    spy.mockRestore();
  });

  it('persists a 30-minute pause for rate limits', async () => {
    const { db, updates } = makeUpdateDb();
    await pauseForRateLimit(db, 'acc', 'Meta rate limit', now);
    expect(updates[0].eq).toEqual([['account_id', 'acc']]);
    expect(updates[0].patch).toMatchObject({
      sending_pause_code: 'rate_limit',
      sending_pause_reason: 'Meta rate limit',
      sending_paused_at: now.toISOString(),
      sending_paused_until: new Date(now.getTime() + RATE_LIMIT_PAUSE_MS).toISOString(),
    });
  });
});

describe('deriveHealthPauseUpdate', () => {
  const now = new Date('2026-12-25T12:00:00.000Z');
  const activeLimit = {
    currentPauseCode: 'rate_limit',
    currentPauseUntil: new Date(now.getTime() + 20 * 60 * 1000).toISOString(),
  };

  it('sets an indefinite quality_red pause when connected and RED', () => {
    expect(
      deriveHealthPauseUpdate({
        healthState: 'connected',
        quality: 'RED',
        currentPauseCode: null,
        currentPauseUntil: null,
        now,
      })
    ).toMatchObject({
      sending_paused_at: now.toISOString(),
      sending_paused_until: null,
      sending_pause_code: 'quality_red',
      sending_pause_reason: QUALITY_RED_REASON,
    });
  });

  it('leaves an existing quality_red pause alone', () => {
    expect(
      deriveHealthPauseUpdate({
        healthState: 'connected',
        quality: 'RED',
        currentPauseCode: 'quality_red',
        currentPauseUntil: null,
        now,
      })
    ).toBeNull();
  });

  it('does not overwrite an active rate-limit or failure pause when RED', () => {
    expect(
      deriveHealthPauseUpdate({
        healthState: 'connected',
        quality: 'RED',
        ...activeLimit,
        now,
      })
    ).toBeNull();
    expect(
      deriveHealthPauseUpdate({
        healthState: 'connected',
        quality: 'RED',
        currentPauseCode: 'failure_streak',
        currentPauseUntil: activeLimit.currentPauseUntil,
        now,
      })
    ).toBeNull();
  });

  it('replaces an expired timed pause with quality_red when RED', () => {
    expect(
      deriveHealthPauseUpdate({
        healthState: 'connected',
        quality: 'RED',
        currentPauseCode: 'rate_limit',
        currentPauseUntil: new Date(now.getTime() - 60 * 1000).toISOString(),
        now,
      })
    ).toMatchObject({ sending_pause_code: 'quality_red' });
  });

  it('clears a quality_red pause when quality is GREEN or YELLOW', () => {
    for (const quality of ['GREEN', 'YELLOW'] as const) {
      expect(
        deriveHealthPauseUpdate({
          healthState: 'connected',
          quality,
          currentPauseCode: 'quality_red',
          currentPauseUntil: null,
          now,
        })
      ).toEqual({
        sending_paused_at: null,
        sending_paused_until: null,
        sending_pause_code: null,
        sending_pause_reason: null,
      });
    }
  });

  it('never clears rate-limit or failure-strike pauses on healthy quality', () => {
    for (const code of ['rate_limit', 'failure_streak'] as const) {
      expect(
        deriveHealthPauseUpdate({
          healthState: 'connected',
          quality: 'GREEN',
          currentPauseCode: code,
          currentPauseUntil: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
          now,
        })
      ).toBeNull();
    }
  });

  it('does nothing when health is not connected', () => {
    expect(
      deriveHealthPauseUpdate({
        healthState: 'unavailable',
        quality: 'RED',
        currentPauseCode: null,
        currentPauseUntil: null,
        now,
      })
    ).toBeNull();
  });
});

describe('loadStoredSendingHealthGate', () => {
  const now = new Date('2026-12-27T12:00:00.000Z');

  function dbReturning(result: { data: unknown; error: { message: string } | null }) {
    return {
      from: vi.fn(() => {
        const b = {
          select: vi.fn(() => b),
          eq: vi.fn(() => b),
          maybeSingle: vi.fn(async () => result),
        };
        return b;
      }),
    } as unknown as SupabaseClient;
  }

  it('blocks from the stored pause snapshot without calling Meta', async () => {
    const gate = await loadStoredSendingHealthGate(
      dbReturning({
        data: {
          sending_paused_at: '2026-12-27T11:30:00.000Z',
          sending_paused_until: '2026-12-27T13:00:00.000Z',
          sending_pause_reason: 'rate limited',
        },
        error: null,
      }),
      'acct-1',
      now
    );
    expect(gate).toEqual({ allowed: false, code: 'sending_paused', reason: 'rate limited' });
  });

  it('blocks RED quality stored in the snapshot', async () => {
    const gate = await loadStoredSendingHealthGate(
      dbReturning({ data: { health_state: 'connected', health_quality: 'RED' }, error: null }),
      'acct-1',
      now
    );
    expect(gate).toMatchObject({ allowed: false, code: 'sending_paused' });
  });

  it('defers missing config or read errors to the caller', async () => {
    await expect(
      loadStoredSendingHealthGate(dbReturning({ data: null, error: null }), 'acct-1', now)
    ).resolves.toEqual({ allowed: true });

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(
      loadStoredSendingHealthGate(
        dbReturning({ data: null, error: { message: 'db down' } }),
        'acct-1',
        now
      )
    ).resolves.toEqual({ allowed: true });
    warn.mockRestore();
  });
});
