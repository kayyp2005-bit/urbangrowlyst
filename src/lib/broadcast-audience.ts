import type { SupabaseClient } from '@supabase/supabase-js';

import {
  findPhoneCountry,
  phoneCountryLikePattern,
  phoneMatchesCountry,
} from '@/lib/contacts/phone-country';
import { normalizeKey } from '@/lib/contacts/dedupe';
import { fetchAllInChunks, fetchAllPages } from '@/lib/supabase/paged-query';
import {
  isContactOptedIn,
  type OptInStatus,
} from '@/lib/whatsapp/consent';
import type { Contact } from '@/types';

export type CustomFieldOperator = 'is' | 'is_not' | 'contains';

export interface CustomFieldFilter {
  fieldId: string;
  operator: CustomFieldOperator;
  value: string;
}

export type AudienceType = 'all' | 'tags' | 'custom_field' | 'csv';

export interface CsvAudienceRow {
  phone: string;
  name?: string;
  /** Explicit consent from the CSV's opt-in column, when it had one. */
  optInStatus?: OptInStatus | null;
}

export interface AudienceConfig {
  type: AudienceType;
  tagIds?: string[];
  customField?: CustomFieldFilter;
  csvContacts?: CsvAudienceRow[];
  excludeTagIds?: string[];
  countryCode?: string;
}

async function withContext<T>(label: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to fetch ${label}: ${message}`);
  }
}

export function fetchTaggedContactIds(
  db: SupabaseClient,
  tagIds: readonly string[],
): Promise<Set<string>> {
  return withContext('contact tags', async () => {
    const rows = await fetchAllInChunks<{ contact_id: string }, string>(
      tagIds,
      (slice, from, to) =>
        db
          .from('contact_tags')
          .select('contact_id')
          .in('tag_id', slice)
          .order('id')
          .range(from, to),
    );
    return new Set(rows.map((row) => row.contact_id));
  });
}

export function fetchCustomFieldContactIds(
  db: SupabaseClient,
  filter: CustomFieldFilter,
): Promise<Set<string>> {
  return withContext('custom field matches', async () => {
    const { fieldId, operator, value } = filter;
    const rows = await fetchAllPages<{ contact_id: string }>((from, to) => {
      let query = db
        .from('contact_custom_values')
        .select('contact_id')
        .eq('custom_field_id', fieldId);
      if (operator === 'is') query = query.eq('value', value);
      else if (operator === 'is_not') query = query.neq('value', value);
      else query = query.ilike('value', `%${value}%`);
      return query.order('id').range(from, to);
    });
    return new Set(rows.map((row) => row.contact_id));
  });
}

export function fetchContactsByIds(
  db: SupabaseClient,
  ids: readonly string[],
): Promise<Contact[]> {
  return withContext('contacts', () =>
    fetchAllInChunks<Contact, string>(ids, (slice, from, to) =>
      db.from('contacts').select('*').in('id', slice).order('id').range(from, to),
    ),
  );
}

export function fetchAllContacts(
  db: SupabaseClient,
  phonePattern: string | null = null,
): Promise<Contact[]> {
  return withContext('contacts', () =>
    fetchAllPages<Contact>((from, to) => {
      const query = db.from('contacts').select('*');
      const filtered = phonePattern
        ? query.like('phone_normalized', phonePattern)
        : query;
      return filtered.order('id').range(from, to);
    }),
  );
}

/**
 * Narrow a set of contact ids to those that explicitly opted in to
 * WhatsApp messages (ban-prevention gate: unknown/opted-out/DNC rows
 * never enter a broadcast audience or its preview count).
 */
export async function fetchEligibleContactIds(
  db: SupabaseClient,
  ids: readonly string[],
): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await fetchAllInChunks<{ id: string }, string>(
    ids,
    (slice, from, to) =>
      db
        .from('contacts')
        .select('id')
        .in('id', slice)
        .eq('opt_in_status', 'opted_in')
        .eq('do_not_contact', false)
        .order('id')
        .range(from, to),
  );
  return new Set(rows.map((row) => row.id));
}

export function fetchCountryContactIds(
  db: SupabaseClient,
  phonePattern: string,
): Promise<Set<string>> {
  return withContext('contacts by country', async () => {
    const rows = await fetchAllPages<{ id: string }>((from, to) =>
      db
        .from('contacts')
        .select('id')
        .like('phone_normalized', phonePattern)
        .order('id')
        .range(from, to),
    );
    return new Set(rows.map((row) => row.id));
  });
}

function hasUnknownCountry(audience: AudienceConfig): boolean {
  return Boolean(audience.countryCode) && !findPhoneCountry(audience.countryCode);
}

function csvRowsInCountry(audience: AudienceConfig): CsvAudienceRow[] {
  const rows = audience.csvContacts ?? [];
  const { countryCode } = audience;
  if (!countryCode) return rows;
  return rows.filter((row) => phoneMatchesCountry(row.phone, countryCode));
}

async function fetchCountryFilter(
  db: SupabaseClient,
  audience: AudienceConfig,
): Promise<Set<string> | null> {
  const pattern = phoneCountryLikePattern(audience.countryCode);
  return pattern ? fetchCountryContactIds(db, pattern) : null;
}

async function fetchExcludedIds(
  db: SupabaseClient,
  audience: AudienceConfig,
): Promise<Set<string>> {
  if (!audience.excludeTagIds || audience.excludeTagIds.length === 0) {
    return new Set();
  }
  return fetchTaggedContactIds(db, audience.excludeTagIds);
}

function hasCustomFieldFilter(
  audience: AudienceConfig,
): audience is AudienceConfig & { customField: CustomFieldFilter } {
  return Boolean(audience.customField?.fieldId);
}

async function fetchAudienceContactIds(
  db: SupabaseClient,
  audience: AudienceConfig,
): Promise<Set<string> | null> {
  if (audience.type === 'tags' && audience.tagIds && audience.tagIds.length > 0) {
    return fetchTaggedContactIds(db, audience.tagIds);
  }
  if (audience.type === 'custom_field' && hasCustomFieldFilter(audience)) {
    return fetchCustomFieldContactIds(db, audience.customField);
  }
  return null;
}

export async function resolveAudienceContacts(
  db: SupabaseClient,
  audience: AudienceConfig,
  resolveCsv: (rows: CsvAudienceRow[]) => Promise<Contact[]>,
): Promise<Contact[]> {
  if (hasUnknownCountry(audience)) return [];
  const excluded = await fetchExcludedIds(db, audience);
  const keep = (contact: Contact) =>
    !excluded.has(contact.id) && isContactOptedIn(contact);

  if (audience.type === 'all') {
    const pattern = phoneCountryLikePattern(audience.countryCode);
    return (await fetchAllContacts(db, pattern)).filter(keep);
  }
  if (audience.type === 'csv') {
    const rows = csvRowsInCountry(audience);
    if (rows.length === 0) return [];
    return (await resolveCsv(rows)).filter(keep);
  }

  const ids = await fetchAudienceContactIds(db, audience);
  if (!ids) return [];
  const inCountry = await fetchCountryFilter(db, audience);
  const wanted = [...ids].filter(
    (id) => !excluded.has(id) && (!inCountry || inCountry.has(id)),
  );
  if (wanted.length === 0) return [];
  return (await fetchContactsByIds(db, wanted)).filter(isContactOptedIn);
}

interface StoredConsent {
  phone_normalized: string | null;
  opt_in_status: string | null;
  do_not_contact: boolean | null;
}

/**
 * Count sendable CSV rows: rows with an explicit CSV status follow it;
 * legacy rows (no status column / blank cell) follow the stored consent
 * of the matching contact, so resuming an existing opted-in audience
 * keeps working without re-exporting the opt-in column.
 */
async function countEligibleCsvRows(
  db: SupabaseClient,
  rows: readonly CsvAudienceRow[],
): Promise<number> {
  const unique: CsvAudienceRow[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const key = normalizeKey(row.phone);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(row);
  }

  const legacyKeys = [
    ...new Set(
      unique
        .filter((row) => row.optInStatus == null)
        .map((row) => normalizeKey(row.phone)),
    ),
  ];
  const stored = new Map<string, StoredConsent>();
  if (legacyKeys.length > 0) {
    const found = await fetchAllInChunks<StoredConsent, string>(
      legacyKeys,
      (slice, from, to) =>
        db
          .from('contacts')
          .select('phone_normalized, opt_in_status, do_not_contact')
          .in('phone_normalized', slice)
          .order('id')
          .range(from, to),
    );
    for (const row of found) {
      if (row.phone_normalized) stored.set(row.phone_normalized, row);
    }
  }

  let count = 0;
  for (const row of unique) {
    if (row.optInStatus != null) {
      if (isContactOptedIn({ opt_in_status: row.optInStatus })) count++;
    } else {
      const match = stored.get(normalizeKey(row.phone));
      if (match && isContactOptedIn(match)) count++;
    }
  }
  return count;
}

export async function countAudience(
  db: SupabaseClient,
  audience: AudienceConfig,
): Promise<number | null> {
  if (hasUnknownCountry(audience)) return 0;

  if (audience.type === 'csv') {
    if (!audience.csvContacts || audience.csvContacts.length === 0) {
      return null;
    }
    const rows = csvRowsInCountry(audience);
    if (rows.length === 0) return 0;
    return countEligibleCsvRows(db, rows);
  }

  const excluded = await fetchExcludedIds(db, audience);

  if (audience.type === 'all') {
    const pattern = phoneCountryLikePattern(audience.countryCode);
    if (pattern) {
      const inCountry = await fetchCountryFilter(db, audience);
      const wanted = [...(inCountry ?? [])].filter((id) => !excluded.has(id));
      if (wanted.length === 0) return 0;
      const eligible = await fetchEligibleContactIds(db, wanted);
      return eligible.size;
    }
    const { count, error } = await db
      .from('contacts')
      .select('id', { count: 'exact', head: true })
      .eq('opt_in_status', 'opted_in')
      .eq('do_not_contact', false);
    if (error) throw new Error(`Failed to count contacts: ${error.message}`);
    const total = count ?? 0;
    if (excluded.size === 0) return total;
    const excludedEligible = await fetchEligibleContactIds(db, [...excluded]);
    return Math.max(0, total - excludedEligible.size);
  }

  if (audience.type === 'custom_field' && !audience.customField?.value) {
    return null;
  }

  const ids = await fetchAudienceContactIds(db, audience);
  if (!ids) return null;
  const inCountry = await fetchCountryFilter(db, audience);
  const wanted = [...ids].filter(
    (id) => !excluded.has(id) && (!inCountry || inCountry.has(id)),
  );
  if (wanted.length === 0) return 0;
  const eligible = await fetchEligibleContactIds(db, wanted);
  return eligible.size;
}
