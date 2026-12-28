import { describe, expect, it } from 'vitest';

import { isAgencyAdminEmail, parseAgencyAdminEmails } from './allowlist';

describe('parseAgencyAdminEmails', () => {
  it('fails closed when the env var is unset or blank', () => {
    expect(parseAgencyAdminEmails(undefined)).toEqual([]);
    expect(parseAgencyAdminEmails(null)).toEqual([]);
    expect(parseAgencyAdminEmails('')).toEqual([]);
    expect(parseAgencyAdminEmails(' , , ')).toEqual([]);
  });

  it('splits, trims, lowercases and dedupes the list', () => {
    expect(
      parseAgencyAdminEmails(' Me@Agency.com , ops@agency.com,me@agency.com '),
    ).toEqual(['me@agency.com', 'ops@agency.com']);
  });
});

describe('isAgencyAdminEmail', () => {
  it('matches case-insensitively against the configured list', () => {
    const raw = 'Boss@Agency.com, ops@agency.com';
    expect(isAgencyAdminEmail('boss@agency.com', raw)).toBe(true);
    expect(isAgencyAdminEmail('  OPS@AGENCY.COM  ', raw)).toBe(true);
    expect(isAgencyAdminEmail('owner@sugarandcrumb.demo', raw)).toBe(false);
  });

  it('never falls back to a default address when the env var is unset or blank', () => {
    expect(isAgencyAdminEmail('admin@urbangrowlyst.local', undefined)).toBe(false);
    expect(isAgencyAdminEmail('ADMIN@URBANGROWLYST.LOCAL', '')).toBe(false);
    expect(isAgencyAdminEmail('admin@urbangrowlyst.local', ' , , ')).toBe(false);
    expect(isAgencyAdminEmail('owner@sugarandcrumb.demo', '')).toBe(false);
  });

  it('never matches missing or blank emails', () => {
    expect(isAgencyAdminEmail(null, 'admin@urbangrowlyst.local')).toBe(false);
    expect(isAgencyAdminEmail(undefined, 'admin@urbangrowlyst.local')).toBe(false);
    expect(isAgencyAdminEmail('', 'admin@urbangrowlyst.local')).toBe(false);
    expect(isAgencyAdminEmail('   ', 'admin@urbangrowlyst.local')).toBe(false);
  });

  it('replaces the default once the env var lists any email', () => {
    expect(isAgencyAdminEmail('admin@urbangrowlyst.local', 'me@agency.com')).toBe(false);
    expect(isAgencyAdminEmail('me@agency.com', 'me@agency.com')).toBe(true);
  });
});
