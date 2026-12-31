import { describe, expect, it } from 'vitest';

import { generateTempPassword } from './password';

describe('generateTempPassword', () => {
  it('returns a paste-safe temporary password with mixed characters and a digit', () => {
    const pw = generateTempPassword();
    expect(pw).toMatch(/^Ug![A-Za-z0-9_-]{12}9$/);
  });

  it('generates a different password each time', () => {
    expect(generateTempPassword()).not.toBe(generateTempPassword());
  });
});
