import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  applyInboundOptOut,
  consentFieldsForStatus,
  isContactOptedIn,
  isContactSuppressed,
  isOptOutMessage,
  resolveConsentInput,
} from './consent';

describe('isOptOutMessage', () => {
  it('matches Meta opt-out keywords regardless of case, spacing, and edge punctuation', () => {
    for (const text of [
      'STOP',
      ' stop ',
      'Stop!',
      'STOPALL',
      'stop all.',
      'Unsubscribe',
      'CANCEL',
      'end',
      'Quit',
      'opt out',
      'OPT-OUT',
      'optout',
    ]) {
      expect(isOptOutMessage(text), text).toBe(true);
    }
  });

  it('does not match sentences that merely contain a keyword', () => {
    for (const text of [
      '',
      null,
      undefined,
      'please stop the music',
      "don't cancel my order",
      'I want to unsubscribe from emails',
      'stop delivery on Friday',
    ]) {
      expect(isOptOutMessage(text), String(text)).toBe(false);
    }
  });
});

describe('contact consent helpers', () => {
  it('treats opted_out or do_not_contact as suppressed', () => {
    expect(isContactSuppressed({ opt_in_status: 'opted_out' })).toBe(true);
    expect(isContactSuppressed({ do_not_contact: true })).toBe(true);
    expect(isContactSuppressed({ opt_in_status: 'opted_in' })).toBe(false);
    expect(isContactSuppressed({})).toBe(false);
  });

  it('only allows broadcast when explicitly opted in and not DNC', () => {
    expect(
      isContactOptedIn({ opt_in_status: 'opted_in', do_not_contact: false })
    ).toBe(true);
    expect(
      isContactOptedIn({ opt_in_status: 'opted_in', do_not_contact: true })
    ).toBe(false);
    expect(isContactOptedIn({ opt_in_status: 'unknown' })).toBe(false);
    expect(isContactOptedIn({ opt_in_status: 'opted_out' })).toBe(false);
    expect(isContactOptedIn({})).toBe(false);
  });

  it('sets consistent timestamps for each status', () => {
    const now = new Date('2026-12-25T10:00:00.000Z');
    expect(consentFieldsForStatus('opted_in', {}, now)).toEqual({
      opt_in_status: 'opted_in',
      do_not_contact: false,
      opt_in_at: '2026-12-25T10:00:00.000Z',
      opt_out_at: null,
    });
    expect(
      consentFieldsForStatus(
        'opted_in',
        { opt_in_at: '2026-01-01T00:00:00.000Z', opt_out_at: '2026-02-01T00:00:00.000Z' },
        now
      )
    ).toMatchObject({
      do_not_contact: false,
      opt_in_at: '2026-01-01T00:00:00.000Z',
      opt_out_at: null,
    });
    expect(consentFieldsForStatus('opted_out', {}, now)).toEqual({
      opt_in_status: 'opted_out',
      do_not_contact: true,
      opt_in_at: null,
      opt_out_at: '2026-12-25T10:00:00.000Z',
    });
    expect(consentFieldsForStatus('unknown', {}, now)).toEqual({
      opt_in_status: 'unknown',
      do_not_contact: false,
      opt_in_at: null,
      opt_out_at: null,
    });
  });
});

describe('resolveConsentInput', () => {
  const now = new Date('2026-12-25T10:00:00.000Z');

  it('returns null fields when neither consent key is present', () => {
    expect(resolveConsentInput({}, {}, now)).toEqual({ ok: true, fields: null });
  });

  it('rejects invalid status or non-boolean DNC', () => {
    expect(resolveConsentInput({ opt_in_status: 'yes' }, {}, now)).toMatchObject({
      ok: false,
    });
    expect(resolveConsentInput({ do_not_contact: 'true' }, {}, now)).toMatchObject({
      ok: false,
    });
  });

  it('forces DNC true whenever opted_out, even if false was passed', () => {
    const result = resolveConsentInput(
      { opt_in_status: 'opted_out', do_not_contact: false },
      {},
      now
    );
    expect(result).toMatchObject({
      ok: true,
      fields: { opt_in_status: 'opted_out', do_not_contact: true },
    });
  });

  it('clears DNC when switching to opted_in unless explicitly set true', () => {
    const result = resolveConsentInput(
      { opt_in_status: 'opted_in' },
      { opt_in_status: 'opted_out', do_not_contact: true, opt_out_at: '2026-01-01T00:00:00.000Z' },
      now
    );
    expect(result).toMatchObject({
      ok: true,
      fields: {
        opt_in_status: 'opted_in',
        do_not_contact: false,
        opt_in_at: '2026-12-25T10:00:00.000Z',
        opt_out_at: null,
      },
    });
  });

  it('refuses to clear DNC on an opted-out contact without opting in', () => {
    const result = resolveConsentInput(
      { do_not_contact: false },
      { opt_in_status: 'opted_out', do_not_contact: true },
      now
    );
    expect(result.ok).toBe(false);
  });

  it('allows setting DNC true while retaining status', () => {
    const result = resolveConsentInput(
      { do_not_contact: true },
      { opt_in_status: 'unknown', do_not_contact: false },
      now
    );
    expect(result).toMatchObject({
      ok: true,
      fields: { opt_in_status: 'unknown', do_not_contact: true },
    });
  });
});

describe('applyInboundOptOut', () => {
  function makeDb(result: { error: { message: string } | null }) {
    const calls: { update?: Record<string, unknown>; eq: Array<[string, unknown]> } = {
      eq: [],
    };
    const db = {
      from: vi.fn((table: string) => {
        expect(table).toBe('contacts');
        return {
          update: vi.fn((patch: Record<string, unknown>) => {
            calls.update = patch;
            return {
              eq: vi.fn((col: string, val: unknown) => {
                calls.eq.push([col, val]);
                return {
                  eq: vi.fn(async (col2: string, val2: unknown) => {
                    calls.eq.push([col2, val2]);
                    return result;
                  }),
                };
              }),
            };
          }),
        };
      }),
    } as unknown as SupabaseClient;
    return { db, calls };
  }

  it('ignores non-keyword text without touching the DB', async () => {
    const from = vi.fn();
    const db = { from } as unknown as SupabaseClient;
    await expect(applyInboundOptOut(db, 'acc', 'ct', 'hello')).resolves.toBe(false);
    expect(from).not.toHaveBeenCalled();
  });

  it('marks the contact opted_out + DNC with timestamp, scoped to account', async () => {
    const { db, calls } = makeDb({ error: null });
    await expect(
      applyInboundOptOut(db, 'acc', 'ct', ' STOP! ', new Date('2026-12-25T10:00:00.000Z'))
    ).resolves.toBe(true);
    expect(calls.update).toMatchObject({
      opt_in_status: 'opted_out',
      do_not_contact: true,
      opt_out_at: '2026-12-25T10:00:00.000Z',
    });
    expect(calls.eq).toEqual([
      ['id', 'ct'],
      ['account_id', 'acc'],
    ]);
  });

  it('throws on a DB error so the webhook can retry', async () => {
    const { db } = makeDb({ error: { message: 'boom' } });
    await expect(applyInboundOptOut(db, 'acc', 'ct', 'STOP')).rejects.toThrow('boom');
  });
});
