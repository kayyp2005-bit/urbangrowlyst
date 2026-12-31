// Server-only temporary-password generator shared by the agency routes
// (owner password reset + new client creation). Kept out of client code.

import { randomBytes } from 'node:crypto';

export function generateTempPassword(): string {
  // "Ug!" + 12 base64url chars + digit → comfortably above any minimum,
  // mixed case, and safe to paste into a chat message.
  return `Ug!${randomBytes(9).toString('base64url').slice(0, 12)}9`;
}
