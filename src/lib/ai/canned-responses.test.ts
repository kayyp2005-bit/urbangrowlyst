import { describe, it, expect } from 'vitest'
import {
  matchCannedResponse,
  normalizeForMatch,
  type CannedResponseFile,
} from './canned-responses'

const FILE: CannedResponseFile = {
  default: 'default reply',
  entries: [
    { id: 'greeting', keywords: ['hi', 'hello'], response: 'greeting reply' },
    { id: 'pricing', keywords: ['price', 'how much'], response: 'pricing reply' },
    { id: 'order', keywords: ['order status'], response: 'order reply' },
    { id: 'human', keywords: ['human', 'agent'], response: 'human reply' },
  ],
}

describe('normalizeForMatch', () => {
  it('lowercases, strips accents, and collapses punctuation into spaces', () => {
    expect(normalizeForMatch('  HÉLLO,   wörld!! ')).toBe('hello world')
  })

  it('keeps apostrophes so contractions stay one token', () => {
    expect(normalizeForMatch("It doesn't work")).toBe("it doesn't work")
  })
})

describe('matchCannedResponse', () => {
  it('matches a single keyword on a whole-word basis', () => {
    expect(matchCannedResponse('Hi there!', FILE)).toBe('greeting reply')
  })

  it('does not match a keyword inside another word', () => {
    // "this" contains "hi" but is a different word.
    expect(matchCannedResponse('This is fine', FILE)).toBe('default reply')
  })

  it('matches multi-word phrases', () => {
    expect(matchCannedResponse('How much does it cost?', FILE)).toBe(
      'pricing reply',
    )
  })

  it('is case- and accent-insensitive', () => {
    expect(matchCannedResponse('HÓW MUCH?', FILE)).toBe('pricing reply')
  })

  it('prefers the more specific entry when several match', () => {
    const file: CannedResponseFile = {
      default: 'default reply',
      entries: [
        { keywords: ['order'], response: 'generic order reply' },
        { keywords: ['order status'], response: 'specific order reply' },
      ],
    }
    expect(matchCannedResponse('Where is my order status?', file)).toBe(
      'specific order reply',
    )
  })

  it('matches keywords in scripts without spaces (CJK)', () => {
    const file: CannedResponseFile = {
      default: 'default reply',
      entries: [{ keywords: ['返品'], response: '返品対応' }],
    }
    expect(matchCannedResponse('返品したいのですが', file)).toBe('返品対応')
  })

  it('falls back to the default response when nothing matches', () => {
    expect(matchCannedResponse('Completely unrelated', FILE)).toBe(
      'default reply',
    )
  })

  it('returns null when nothing matches and there is no default', () => {
    expect(
      matchCannedResponse('Completely unrelated', { entries: FILE.entries }),
    ).toBeNull()
  })

  it('falls through to the default when a matched entry has a blank response', () => {
    expect(
      matchCannedResponse('Hi', {
        default: 'default reply',
        entries: [{ keywords: ['hi'], response: '   ' }],
      }),
    ).toBe('default reply')
  })

  it('ignores malformed entries instead of throwing', () => {
    expect(
      matchCannedResponse('Hi', {
        default: 'default reply',
        entries: [
          { keywords: ['hi'], response: '' },
          { keywords: [], response: 'empty keywords' },
        ],
      }),
    ).toBe('default reply')
  })

  it('ships a usable default file', () => {
    expect(matchCannedResponse('Hello!')).toBeTruthy()
    expect(matchCannedResponse('How much does it cost?')).toBeTruthy()
    expect(matchCannedResponse('where is my order')).toBeTruthy()
  })
})
