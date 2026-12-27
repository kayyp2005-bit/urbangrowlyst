import type { SupabaseClient } from '@supabase/supabase-js';

export const OPT_IN_STATUSES = ['unknown', 'opted_in', 'opted_out'] as const;
export type OptInStatus = (typeof OPT_IN_STATUSES)[number];

export const CONTACT_OPTED_OUT_MESSAGE =
  'This contact opted out of WhatsApp messages. Only re-enable messages if they explicitly ask to receive them again.';
export const CONSENT_REQUIRED_MESSAGE =
  'Recipient has not opted in to receive WhatsApp messages.';

export interface ContactConsentLike {
  opt_in_status?: string | null;
  do_not_contact?: boolean | null;
}

export function isOptInStatus(value: unknown): value is OptInStatus {
  return (
    typeof value === 'string' &&
    (OPT_IN_STATUSES as readonly string[]).includes(value)
  );
}

/** True when outbound messages of ANY kind must not be sent. */
export function isContactSuppressed(contact: ContactConsentLike): boolean {
  return (
    contact.do_not_contact === true || contact.opt_in_status === 'opted_out'
  );
}

/** True only for an explicit opt-in with no do-not-contact flag. */
export function isContactOptedIn(contact: ContactConsentLike): boolean {
  return (
    contact.opt_in_status === 'opted_in' && contact.do_not_contact !== true
  );
}

const OPT_OUT_KEYWORDS = new Set([
  'stop',
  'stopall',
  'stop all',
  'unsubscribe',
  'cancel',
  'end',
  'quit',
  'opt out',
  'optout',
]);

/**
 * Exact, case-insensitive opt-out keyword match. Surrounding whitespace and
 * edge punctuation are tolerated ("STOP!", " stop "); sentences that merely
 * contain the word ("please don't stop the music") are not treated as STOP.
 */
export function isOptOutMessage(text: string | null | undefined): boolean {
  if (!text) return false;
  const normalized = text
    .trim()
    .toLowerCase()
    .replace(/^[\s.,!?;:'"()[\]{}\-–—]+/, '')
    .replace(/[\s.,!?;:'"()[\]{}\-–—]+$/, '')
    .replace(/[-–—]+/g, ' ')
    .replace(/\s+/g, ' ');
  return OPT_OUT_KEYWORDS.has(normalized);
}

export interface ConsentFields {
  opt_in_status: OptInStatus;
  do_not_contact: boolean;
  opt_in_at: string | null;
  opt_out_at: string | null;
}

export interface ConsentTimestamps {
  opt_in_at?: string | null;
  opt_out_at?: string | null;
}

/** Build the persisted fields for an explicit consent status choice. */
export function consentFieldsForStatus(
  status: OptInStatus,
  prev: ConsentTimestamps = {},
  now: Date = new Date()
): ConsentFields {
  const nowIso = now.toISOString();
  if (status === 'opted_in') {
    return {
      opt_in_status: 'opted_in',
      do_not_contact: false,
      opt_in_at: prev.opt_in_at ?? nowIso,
      opt_out_at: null,
    };
  }
  if (status === 'opted_out') {
    return {
      opt_in_status: 'opted_out',
      do_not_contact: true,
      opt_in_at: prev.opt_in_at ?? null,
      opt_out_at: prev.opt_out_at ?? nowIso,
    };
  }
  return {
    opt_in_status: 'unknown',
    do_not_contact: false,
    opt_in_at: null,
    opt_out_at: null,
  };
}

/**
 * Merge a CSV row's explicit consent cell onto an existing contact.
 * Imported data may tighten consent but must never lift a recorded
 * opt-out or do-not-contact flag. Returns null when the contact should
 * be left untouched.
 */
export function consentFieldsForImport(
  imported: OptInStatus | null | undefined,
  existing: ContactConsentLike & ConsentTimestamps,
  now: Date = new Date()
): ConsentFields | null {
  if (!isOptInStatus(imported)) return null;
  if (isContactSuppressed(existing) && imported !== 'opted_out') return null;

  const fields = consentFieldsForStatus(
    imported,
    {
      opt_in_at: existing.opt_in_at ?? null,
      opt_out_at: existing.opt_out_at ?? null,
    },
    now
  );
  const unchanged =
    existing.opt_in_status === fields.opt_in_status &&
    Boolean(existing.do_not_contact) === fields.do_not_contact &&
    (existing.opt_in_at ?? null) === fields.opt_in_at &&
    (existing.opt_out_at ?? null) === fields.opt_out_at;
  return unchanged ? null : fields;
}

export type ConsentInputResult =
  | { ok: true; fields: ConsentFields | null }
  | { ok: false; error: string };

/**
 * Validate public API consent fields and turn them into a full, internally
 * consistent consent patch. Returns `fields: null` when neither key is given.
 */
export function resolveConsentInput(
  input: { opt_in_status?: unknown; do_not_contact?: unknown },
  prev: ContactConsentLike & ConsentTimestamps = {},
  now: Date = new Date()
): ConsentInputResult {
  const hasStatus = input.opt_in_status !== undefined;
  const hasDnc = input.do_not_contact !== undefined;
  if (!hasStatus && !hasDnc) return { ok: true, fields: null };

  if (hasStatus && !isOptInStatus(input.opt_in_status)) {
    return {
      ok: false,
      error: "'opt_in_status' must be one of 'unknown', 'opted_in', or 'opted_out'",
    };
  }
  if (hasDnc && typeof input.do_not_contact !== 'boolean') {
    return { ok: false, error: "'do_not_contact' must be a boolean" };
  }

  const prevStatus: OptInStatus = isOptInStatus(prev.opt_in_status)
    ? prev.opt_in_status
    : 'unknown';
  const status: OptInStatus = hasStatus
    ? (input.opt_in_status as OptInStatus)
    : prevStatus;

  if (!hasStatus && input.do_not_contact === false && prevStatus === 'opted_out') {
    return {
      ok: false,
      error:
        "Cannot clear 'do_not_contact' while the contact is opted out; set 'opt_in_status' to 'opted_in' to re-enable messages.",
    };
  }

  const fields = consentFieldsForStatus(status, prev, now);
  if (hasDnc) fields.do_not_contact = input.do_not_contact as boolean;
  // An opted-out contact must always stay do_not_contact (DB check constraint).
  if (fields.opt_in_status === 'opted_out') fields.do_not_contact = true;
  return { ok: true, fields };
}

/**
 * Persist an inbound STOP-style opt-out. Returns true when the text matched
 * and the contact was updated; throws on DB failure so the webhook can return
 * a non-2xx and get retried by Meta.
 */
export async function applyInboundOptOut(
  db: SupabaseClient,
  accountId: string,
  contactId: string,
  text: string | null | undefined,
  now: Date = new Date()
): Promise<boolean> {
  if (!isOptOutMessage(text)) return false;
  const nowIso = now.toISOString();
  const { error } = await db
    .from('contacts')
    .update({
      opt_in_status: 'opted_out',
      do_not_contact: true,
      opt_out_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', contactId)
    .eq('account_id', accountId);
  if (error) {
    throw new Error(`Failed to record WhatsApp opt-out: ${error.message}`);
  }
  return true;
}
