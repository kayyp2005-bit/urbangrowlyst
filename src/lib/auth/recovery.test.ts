import { describe, expect, it } from 'vitest';

import { parseRecoveryFragment } from './recovery';

describe('parseRecoveryFragment', () => {
  it('returns null for an empty or unrelated hash', () => {
    expect(parseRecoveryFragment('')).toBeNull();
    expect(parseRecoveryFragment('#')).toBeNull();
    expect(parseRecoveryFragment('#section-2')).toBeNull();
    expect(parseRecoveryFragment('#access_token=only-one')).toBeNull();
  });

  it('adopts an implicit recovery session', () => {
    const hash =
      '#access_token=at-1&expires_in=3600&expires_at=1799999999&refresh_token=rt-1&token_type=bearer&type=recovery';

    expect(parseRecoveryFragment(hash)).toEqual({
      kind: 'session',
      accessToken: 'at-1',
      refreshToken: 'rt-1',
    });
  });

  it('tolerates a hash without the leading #', () => {
    expect(
      parseRecoveryFragment('access_token=at-2&refresh_token=rt-2&type=recovery'),
    ).toEqual({ kind: 'session', accessToken: 'at-2', refreshToken: 'rt-2' });
  });

  it('decodes percent-encoded token values', () => {
    expect(
      parseRecoveryFragment(
        '#access_token=a%2Bb&refresh_token=c%2Fd&type=recovery',
      ),
    ).toEqual({ kind: 'session', accessToken: 'a+b', refreshToken: 'c/d' });
  });

  it('reports error fragments from Supabase as an error', () => {
    expect(
      parseRecoveryFragment(
        '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
      ),
    ).toEqual({ kind: 'error' });
    expect(parseRecoveryFragment('#error=server_error')).toEqual({
      kind: 'error',
    });
  });

  it('ignores implicit tokens that belong to a different flow', () => {
    expect(
      parseRecoveryFragment(
        '#access_token=at-3&refresh_token=rt-3&type=signup',
      ),
    ).toBeNull();
  });
});
