import raw from './canned-responses.json'

/**
 * Pre-written answers used by the auto-reply bot when BOTH the primary
 * and fallback model calls fail. Kept in `canned-responses.json` so the
 * data is editable without touching code.
 *
 * Matching is keyword-based on the customer's latest message: entries
 * with the most specific matched keywords win; when nothing matches,
 * `default` is sent. Set `default` to an empty string to disable the
 * catch-all (then a total model failure sends nothing, as before).
 */
export interface CannedResponseEntry {
  id?: string
  keywords: string[]
  response: string
}

export interface CannedResponseFile {
  default?: string | null
  entries: CannedResponseEntry[]
}

const DEFAULT_FILE = raw as CannedResponseFile

/**
 * Lower-case, strip accents and turn punctuation into spaces so keyword
 * matching behaves the same regardless of casing/emoji/trailing "?".
 * Apostrophes are kept so contractions like "doesn't" stay one token.
 */
export function normalizeForMatch(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function keywordMatches(
  normalizedMessage: string,
  tokens: Set<string>,
  keyword: string,
): boolean {
  const k = normalizeForMatch(keyword)
  if (!k) return false

  // Plain ASCII words must match a whole token, so "hi" does not fire
  // on "this" and "open" does not fire on "opening" (that entry lists
  // both where intended).
  if (/^[a-z0-9']+$/.test(k)) return tokens.has(k)

  // ASCII phrases ("how much", "not working") match on word boundaries.
  if (/^[a-z0-9' ]+$/.test(k)) {
    return ` ${normalizedMessage} `.includes(` ${k} `)
  }

  // Non-Latin scripts (CJK and friends) don't space-separate words, so
  // fall back to a substring match for those keywords.
  return normalizedMessage.includes(k)
}

/**
 * Pick the best pre-written response for a customer message. Returns
 * `null` only when nothing matches and no default is configured.
 */
export function matchCannedResponse(
  message: string,
  file: CannedResponseFile = DEFAULT_FILE,
): string | null {
  const normalizedMessage = normalizeForMatch(message)
  const tokens = new Set(normalizedMessage ? normalizedMessage.split(' ') : [])

  let bestEntry: CannedResponseEntry | null = null
  let bestScore = 0

  for (const entry of file.entries) {
    if (!Array.isArray(entry.keywords) || typeof entry.response !== 'string') {
      continue
    }
    let score = 0
    for (const keyword of entry.keywords) {
      if (keywordMatches(normalizedMessage, tokens, keyword)) {
        // Longer, more specific keywords beat short generic ones when
        // several entries match the same message.
        score += normalizeForMatch(keyword).length
      }
    }
    if (score > bestScore) {
      bestScore = score
      bestEntry = entry
    }
  }

  if (bestEntry) {
    const text = bestEntry.response.trim()
    if (text) return text
  }

  const fallback = typeof file.default === 'string' ? file.default.trim() : ''
  return fallback || null
}
