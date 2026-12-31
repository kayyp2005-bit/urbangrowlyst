import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { sendWithPhoneVariants } from './engine-send';

describe('sendWithPhoneVariants', () => {
  it('scopes the phone-variant self-heal update to the contact and account', async () => {
    const updates: Array<{
      patch: Record<string, unknown>;
      filters: [string, unknown][];
    }> = [];
    const db = {
      from: vi.fn((table: string) => {
        expect(table).toBe('contacts');
        const filters: [string, unknown][] = [];
        let patch: Record<string, unknown> = {};
        const chain = {
          eq(col: string, val: unknown) {
            filters.push([col, val]);
            return chain;
          },
          then(resolve: (v: unknown) => unknown) {
            updates.push({ patch, filters: [...filters] });
            return Promise.resolve({ error: null }).then(resolve);
          },
        };
        return {
          update(next: Record<string, unknown>) {
            patch = next;
            return chain;
          },
        };
      }),
    } as unknown as SupabaseClient;

    const attempt = vi
      .fn<(phone: string) => Promise<string>>()
      .mockRejectedValueOnce(
        new Error('(#131030) Recipient phone number not in allowed list'),
      )
      .mockResolvedValueOnce('wamid-1');

    const result = await sendWithPhoneVariants(
      db,
      {
        accountId: 'acct-1',
        contact: { id: 'contact-1', phone: '15551234567', wa_user_id: null },
        sendTarget: { target: '15551234567', isPhone: true },
      },
      attempt,
    );

    expect(result).toBe('wamid-1');
    expect(attempt).toHaveBeenCalledTimes(2);
    const workingPhone = attempt.mock.calls[1][0];
    expect(updates).toHaveLength(1);
    expect(updates[0].patch).toEqual({ phone: workingPhone });
    expect(updates[0].filters).toEqual([
      ['id', 'contact-1'],
      ['account_id', 'acct-1'],
    ]);
  });
});
