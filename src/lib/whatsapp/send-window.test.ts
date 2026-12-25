import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  hasOpenServiceWindow,
  SERVICE_WINDOW_MS,
} from './send-window';

function makeDb(result: { data: unknown; error: { message: string } | null }) {
  const filters: Array<[string, unknown]> = [];
  const builder: Record<string, unknown> = {
    select: vi.fn(() => builder),
    eq: vi.fn((col: string, val: unknown) => {
      filters.push([col, val]);
      return builder;
    }),
    gte: vi.fn((col: string, val: unknown) => {
      filters.push([col, val]);
      return builder;
    }),
    limit: vi.fn(() => builder),
    maybeSingle: vi.fn(async () => result),
  };
  const db = {
    from: vi.fn((table: string) => {
      expect(table).toBe('messages');
      return builder;
    }),
  } as unknown as SupabaseClient;
  return { db, filters, builder };
}

describe('hasOpenServiceWindow', () => {
  it('looks for a customer message inside the 24h cutoff', async () => {
    const now = new Date('2026-12-25T12:00:00.000Z');
    const { db, filters, builder } = makeDb({ data: { id: 'm1' }, error: null });
    await expect(hasOpenServiceWindow(db, 'conv-1', now)).resolves.toBe(true);
    expect(builder.select).toHaveBeenCalledWith('id');
    expect(builder.limit).toHaveBeenCalledWith(1);
    expect(filters).toEqual([
      ['conversation_id', 'conv-1'],
      ['sender_type', 'customer'],
      [
        'created_at',
        new Date(now.getTime() - SERVICE_WINDOW_MS).toISOString(),
      ],
    ]);
  });

  it('returns false when no recent customer message exists', async () => {
    const { db } = makeDb({ data: null, error: null });
    await expect(hasOpenServiceWindow(db, 'conv-1')).resolves.toBe(false);
  });

  it('fails closed on a DB error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { db } = makeDb({ data: null, error: { message: 'db down' } });
    await expect(hasOpenServiceWindow(db, 'conv-1')).resolves.toBe(false);
    spy.mockRestore();
  });
});
