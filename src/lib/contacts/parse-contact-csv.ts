/**
 * CSV parsing for the contacts import modal. Shared + unit-tested so
 * tag-column handling stays aligned with phone/name/email/company.
 */

import type { OptInStatus } from '@/lib/whatsapp/consent';

export interface ParsedContactRow {
  phone: string;
  name?: string;
  email?: string;
  company?: string;
  /** Tag names from the optional `tags` column (comma/semicolon separated). */
  tagNames: string[];
  /**
   * WhatsApp consent from an optional `opt_in` column. Present only when
   * the CSV has such a column; `null` means the cell was blank (leave an
   * existing contact's consent untouched).
   */
  optInStatus?: OptInStatus | null;
}

const OPT_IN_HEADERS = ['opt_in', 'opted_in', 'opt_in_status', 'consent'];
const OPT_IN_YES = new Set([
  'yes',
  'y',
  'true',
  '1',
  'opted_in',
  'opted in',
  'opted-in',
  'opt_in',
  'opt in',
  'opt-in',
  'optin',
  'consented',
]);
const OPT_IN_NO = new Set([
  'no',
  'n',
  'false',
  '0',
  'opted_out',
  'opted out',
  'opted-out',
  'opt_out',
  'opt out',
  'opt-out',
  'optout',
  'stop',
  'unsubscribed',
  'unsubscribe',
  'declined',
]);

/**
 * Parse a CSV consent cell. Blank → null (no signal); explicit yes/no
 * variants map to opted_in/opted_out; anything else is conservatively
 * `unknown` so a mislabeled column never grants consent.
 */
export function parseOptInCell(
  value: string | undefined
): OptInStatus | null {
  const cell = value?.replace(/["']/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cell) return null;
  if (OPT_IN_YES.has(cell)) return 'opted_in';
  if (OPT_IN_NO.has(cell)) return 'opted_out';
  return 'unknown';
}

/** Split a CSV cell into unique tag names (case-insensitive de-dupe). */
export function parseTagCell(value: string | undefined): string[] {
  if (!value?.trim()) return [];

  const seen = new Set<string>();
  const names: string[] = [];

  for (const part of value.split(/[,;]/)) {
    const name = part.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }

  return names;
}

export interface ParseContactCsvResult {
  rows: ParsedContactRow[];
  /**
   * True when the CSV header includes the required `phone` column.
   * `rows` is empty both when the column is missing and when the file
   * simply has no usable data rows; callers that need to tell those
   * apart (to pick the right error message) read this flag.
   */
  hasPhoneColumn: boolean;
  /** True when the CSV header includes a `tags` column. */
  hasTagsColumn: boolean;
  /** True when the CSV header includes a `company` column. */
  hasCompanyColumn: boolean;
  /** True when the CSV header includes a WhatsApp opt-in column. */
  hasOptInColumn: boolean;
}

export function parseContactCsv(text: string): ParseContactCsvResult {
  // Excel's "CSV UTF-8" starts with a byte-order mark, which would make the
  // first header "\ufeffphone" and hide the phone column.
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return {
      rows: [],
      hasPhoneColumn: false,
      hasTagsColumn: false,
      hasCompanyColumn: false,
      hasOptInColumn: false,
    };
  }

  // Detect the delimiter from the header (always one physical line), then
  // parse the whole document so quoted fields may span newlines and carry
  // escaped quotes ("" → ").
  const headerLine = cleaned.split(/\r?\n/, 1)[0];
  const delimiter = detectDelimiter(headerLine);
  const records = parseCsvRows(cleaned, delimiter);
  if (records.length < 2) {
    return {
      rows: [],
      hasPhoneColumn: false,
      hasTagsColumn: false,
      hasCompanyColumn: false,
      hasOptInColumn: false,
    };
  }

  const headers = records[0].map((h) =>
    h.trim().toLowerCase().replace(/["']/g, '')
  );

  const phoneIdx = headers.indexOf('phone');
  if (phoneIdx === -1) {
    return {
      rows: [],
      hasPhoneColumn: false,
      hasTagsColumn: false,
      hasCompanyColumn: false,
      hasOptInColumn: false,
    };
  }

  const nameIdx = headers.indexOf('name');
  const emailIdx = headers.indexOf('email');
  const companyIdx = headers.indexOf('company');
  const tagsIdx = headers.indexOf('tags');
  const optInIdx = headers.findIndex((h) =>
    OPT_IN_HEADERS.includes(h.replace(/[\s-]+/g, '_'))
  );

  const rows: ParsedContactRow[] = [];

  for (let i = 1; i < records.length; i++) {
    const values = records[i];
    // Skip blank physical lines (a record with no cells).
    if (values.length === 1 && values[0] === '') continue;

    // A row with no usable phone is pushed through rather than dropped
    // here — dedupeByPhone (shared with the webhook/manual-form paths)
    // already treats an empty normalized key as invalid, and counting
    // it there means the import result can tell the user "N contacts
    // had no phone" instead of the row just vanishing with the total
    // row count silently short of what's actually in the file.
    const phone = values[phoneIdx]?.trim() ?? '';

    rows.push({
      phone,
      name:
        nameIdx >= 0 ? values[nameIdx]?.trim() || undefined : undefined,
      email:
        emailIdx >= 0 ? values[emailIdx]?.trim() || undefined : undefined,
      company:
        companyIdx >= 0 ? values[companyIdx]?.trim() || undefined : undefined,
      tagNames: tagsIdx >= 0 ? parseTagCell(values[tagsIdx]) : [],
      ...(optInIdx >= 0
        ? { optInStatus: parseOptInCell(values[optInIdx]) }
        : {}),
    });
  }

  return {
    rows,
    hasPhoneColumn: true,
    hasTagsColumn: tagsIdx >= 0,
    hasCompanyColumn: companyIdx >= 0,
    hasOptInColumn: optInIdx >= 0,
  };
}

/**
 * Excel writes ";" instead of "," where the decimal separator is a comma
 * (pt-BR, es, most of Europe), and some exports use tabs. Pick the one the
 * header line uses most, outside quotes; "," when there is none.
 */
function detectDelimiter(header: string): string {
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 };
  let inQuotes = false;
  for (const char of header) {
    if (char === '"') inQuotes = !inQuotes;
    else if (!inQuotes && char in counts) counts[char]++;
  }
  let best = ',';
  for (const d of [';', '\t']) if (counts[d] > counts[best]) best = d;
  return best;
}

/**
 * Excel-style single-quoted cells (`'Acme'`, `'+15551234567'`) leave the
 * quotes in place once we stop stripping every apostrophe. Remove one
 * matching outer pair only, so an inner or unmatched apostrophe (`O'Brien`,
 * `'Tis the Season`) is preserved.
 */
function stripOuterSingleQuotes(value: string): string {
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * RFC-4180-style CSV parse over the whole document:
 *  - delimiters and newlines inside a quoted field are literal
 *  - "" inside a quoted field is an escaped double quote
 *  - quotes only open a quoted field at the start of a cell
 *  - \r\n, \n and \r all terminate a record
 */
function parseCsvRows(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let atFieldStart = true;

  const pushField = () => {
    row.push(stripOuterSingleQuotes(field.trim()).trim());
    field = '';
    atFieldStart = true;
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (atFieldStart && (char === ' ' || char === '\t')) {
      // Ignore leading whitespace before a cell / its opening quote.
      continue;
    }

    if (char === '"' && atFieldStart) {
      inQuotes = true;
      atFieldStart = false;
      continue;
    }

    atFieldStart = false;

    if (char === delimiter) {
      pushField();
    } else if (char === '\r' || char === '\n') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      pushRow();
    } else {
      field += char;
    }
  }

  // Flush the final row unless the input ended exactly on a newline.
  if (field.length > 0 || row.length > 0 || !atFieldStart) {
    pushRow();
  }
  return rows;
}
