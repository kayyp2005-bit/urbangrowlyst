import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => vi.fn());

vi.mock('@/lib/flows/admin-client', () => ({
  supabaseAdmin: () => ({ rpc }),
}));

import {
  __resetRateLimitForTests,
  checkRateLimit,
  type RateLimitResult,
} from './rate-limit';

const OPTS = { limit: 3, windowMs: 60_000 };
const hashKey = (key: string) =>
  createHash('sha256').update(key).digest('hex');

describe('checkRateLimit shared store', () => {
  beforeEach(() => {
    __resetRateLimitForTests();
    rpc.mockReset();
    vi.stubEnv('RATE_LIMIT_TEST_SHARED', '1');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://project.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role-key');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    __resetRateLimitForTests();
  });

  it('uses the atomic database function when Supabase is configured', async () => {
    const resetMs = Date.now() + 60_000;
    rpc.mockResolvedValue({
      data: [
        {
          success: true,
          remaining: 2,
          reset_ms: resetMs,
          bucket_limit: 3,
        },
      ],
      error: null,
    });

    const result = (await checkRateLimit('send:user-1', OPTS)) as RateLimitResult;

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('check_rate_limit', {
      p_key: hashKey('send:user-1'),
      p_limit: 3,
      p_window_ms: 60_000,
    });
    expect(result).toEqual({
      success: true,
      remaining: 2,
      reset: resetMs,
      limit: 3,
    });
  });

  it('maps a denied shared result back to the caller', async () => {
    const resetMs = Date.now() + 12_000;
    rpc.mockResolvedValue({
      data: {
        success: false,
        remaining: 0,
        reset_ms: String(resetMs),
        bucket_limit: 3,
      },
      error: null,
    });

    const result = await checkRateLimit('send:user-1', OPTS);

    expect(result).toEqual({
      success: false,
      remaining: 0,
      reset: resetMs,
      limit: 3,
    });
  });

  it('hashes identifiers before storing them in the shared table', async () => {
    rpc.mockResolvedValue({
      data: [{ success: true, remaining: 29, reset_ms: Date.now() + 1000, bucket_limit: 30 }],
      error: null,
    });

    await checkRateLimit('peek:203.0.113.7', {
      limit: 30,
      windowMs: 60_000,
    });

    const args = rpc.mock.calls[0][1] as { p_key: string };
    expect(args.p_key).toBe(hashKey('peek:203.0.113.7'));
    expect(args.p_key).not.toContain('203.0.113.7');
    expect(args.p_key).toHaveLength(64);
  });

  it('falls back to in-memory limiting when the database call fails', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find the function' },
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const first = await checkRateLimit('send:user-1', OPTS);
      const second = await checkRateLimit('send:user-1', OPTS);
      const third = await checkRateLimit('send:user-1', OPTS);
      const fourth = await checkRateLimit('send:user-1', OPTS);

      expect(first.success).toBe(true);
      expect(second.success).toBe(true);
      expect(third.success).toBe(true);
      expect(fourth.success).toBe(false);
      expect(fourth.remaining).toBe(0);
      expect(errorSpy).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('falls back to memory when the RPC returns a malformed row', async () => {
    rpc.mockResolvedValue({ data: [{ success: 'yes' }], error: null });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const result = await checkRateLimit('send:user-2', OPTS);
      expect(result).toMatchObject({ success: true, remaining: 2, limit: 3 });
      expect(errorSpy).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('stays in memory without calling the database when Supabase env is absent', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');

    const result = await checkRateLimit('send:user-3', OPTS);

    expect(rpc).not.toHaveBeenCalled();
    expect(result).toMatchObject({ success: true, remaining: 2, limit: 3 });
  });
});
