import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  deliverable: true,
  pinnedFetch: vi.fn(),
}))

vi.mock('@/lib/webhooks/ssrf', () => ({
  isDeliverableUrl: vi.fn(async () => h.deliverable),
}))
vi.mock('@/lib/webhooks/pinned-fetch', () => ({
  pinnedFetch: (...args: unknown[]) => h.pinnedFetch(...args),
}))

import { downloadMedia, getMediaUrl } from './meta-api'
import { isMetaMediaId, parseMetaMediaDownloadUrl } from './media-url'

function mediaResponse(
  body: BodyInit | null = new Uint8Array([97, 98, 99]),
  init: { status?: number; headers?: Record<string, string> } = {},
) {
  return new Response(body, {
    status: init.status ?? 200,
    headers: init.headers ?? { 'content-type': 'image/jpeg' },
  })
}

beforeEach(() => {
  h.deliverable = true
  h.pinnedFetch.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('media-url helpers', () => {
  it('accepts Graph media ids without path or query metacharacters', () => {
    expect(isMetaMediaId('1234567890')).toBe(true)
    expect(isMetaMediaId('media_abc-1')).toBe(true)
    expect(isMetaMediaId('')).toBe(false)
    expect(isMetaMediaId('../secret')).toBe(false)
    expect(isMetaMediaId('123/456')).toBe(false)
    expect(isMetaMediaId('123?fields=url')).toBe(false)
    expect(isMetaMediaId('123%2f456')).toBe(false)
    expect(isMetaMediaId('a'.repeat(129))).toBe(false)
  })

  it('accepts only HTTPS Meta-owned media hosts', () => {
    expect(parseMetaMediaDownloadUrl('https://lookaside.fbsbx.com/whatsapp/abc')?.hostname).toBe(
      'lookaside.fbsbx.com',
    )
    expect(parseMetaMediaDownloadUrl('https://scontent.xx.fbcdn.net/v/t1/x.jpg')?.hostname).toBe(
      'scontent.xx.fbcdn.net',
    )
    expect(parseMetaMediaDownloadUrl('http://lookaside.fbsbx.com/whatsapp/abc')).toBeNull()
    expect(parseMetaMediaDownloadUrl('https://evil.example/whatsapp/abc')).toBeNull()
    expect(parseMetaMediaDownloadUrl('https://fbsbx.com.evil.example/abc')).toBeNull()
    expect(parseMetaMediaDownloadUrl('https://evilfbsbx.com/abc')).toBeNull()
    expect(parseMetaMediaDownloadUrl('https://user:pass@lookaside.fbsbx.com/abc')).toBeNull()
    expect(parseMetaMediaDownloadUrl('https://lookaside.fbsbx.com:8443/abc')).toBeNull()
    expect(parseMetaMediaDownloadUrl('javascript:alert(1)')).toBeNull()
  })
})

describe('downloadMedia', () => {
  it('fetches a Meta media URL through pinnedFetch with manual redirects', async () => {
    h.pinnedFetch.mockResolvedValueOnce(mediaResponse())

    const result = await downloadMedia({
      downloadUrl: 'https://lookaside.fbsbx.com/whatsapp/abc',
      accessToken: 'tok',
    })

    expect(result.buffer.toString()).toBe('abc')
    expect(result.contentType).toBe('image/jpeg')
    expect(h.pinnedFetch).toHaveBeenCalledWith('https://lookaside.fbsbx.com/whatsapp/abc', {
      headers: { Authorization: 'Bearer tok' },
      redirect: 'manual',
    })
  })

  it('refuses a non-Meta download URL before any request', async () => {
    await expect(
      downloadMedia({ downloadUrl: 'https://evil.example/media', accessToken: 'tok' }),
    ).rejects.toThrow(/untrusted URL/)
    expect(h.pinnedFetch).not.toHaveBeenCalled()
  })

  it('refuses an internal IP literal download URL before any request', async () => {
    await expect(
      downloadMedia({ downloadUrl: 'http://127.0.0.1/media', accessToken: 'tok' }),
    ).rejects.toThrow(/untrusted URL/)
    expect(h.pinnedFetch).not.toHaveBeenCalled()
  })

  it('refuses a Meta URL that resolves to a non-public destination', async () => {
    h.deliverable = false
    await expect(
      downloadMedia({ downloadUrl: 'https://lookaside.fbsbx.com/whatsapp/abc', accessToken: 'tok' }),
    ).rejects.toThrow(/non-public destination/)
    expect(h.pinnedFetch).not.toHaveBeenCalled()
  })

  it('follows a redirect to another Meta CDN host and validates each hop', async () => {
    h.pinnedFetch
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: 'https://scontent.xx.fbcdn.net/v/media.jpg' },
        }),
      )
      .mockResolvedValueOnce(mediaResponse())

    const result = await downloadMedia({
      downloadUrl: 'https://lookaside.fbsbx.com/whatsapp/abc',
      accessToken: 'tok',
    })

    expect(result.buffer.toString()).toBe('abc')
    expect(h.pinnedFetch).toHaveBeenCalledTimes(2)
    expect(h.pinnedFetch.mock.calls[1][0]).toBe('https://scontent.xx.fbcdn.net/v/media.jpg')
  })

  it('refuses a redirect that leaves Meta-owned hosts', async () => {
    h.pinnedFetch.mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { location: 'https://evil.example/steal' },
      }),
    )

    await expect(
      downloadMedia({ downloadUrl: 'https://lookaside.fbsbx.com/whatsapp/abc', accessToken: 'tok' }),
    ).rejects.toThrow(/untrusted host/)
    expect(h.pinnedFetch).toHaveBeenCalledTimes(1)
  })

  it('caps redirect hops', async () => {
    h.pinnedFetch.mockImplementation(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: 'https://lookaside.fbsbx.com/next' },
        }),
    )

    await expect(
      downloadMedia({ downloadUrl: 'https://lookaside.fbsbx.com/start', accessToken: 'tok' }),
    ).rejects.toThrow(/too many times/)
    expect(h.pinnedFetch).toHaveBeenCalledTimes(6)
  })

  it('throws when the download response is not ok', async () => {
    h.pinnedFetch.mockResolvedValueOnce(mediaResponse('nope', { status: 403 }))
    await expect(
      downloadMedia({ downloadUrl: 'https://lookaside.fbsbx.com/whatsapp/abc', accessToken: 'tok' }),
    ).rejects.toThrow(/Media download failed: 403/)
  })
})

describe('getMediaUrl', () => {
  it('rejects a malformed media id before calling Graph', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(getMediaUrl({ mediaId: '../me', accessToken: 'tok' })).rejects.toThrow(
      /Invalid media id/,
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a Graph response whose url is not on a Meta media host', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ url: 'https://evil.example/media' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )

    await expect(getMediaUrl({ mediaId: '1234567890', accessToken: 'tok' })).rejects.toThrow(
      /unexpected media download URL/,
    )
  })

  it('returns the validated lookaside URL and metadata', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            url: 'https://lookaside.fbsbx.com/whatsapp/abc',
            mime_type: 'image/jpeg',
            file_size: '2048',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    )

    await expect(getMediaUrl({ mediaId: '1234567890', accessToken: 'tok' })).resolves.toEqual({
      url: 'https://lookaside.fbsbx.com/whatsapp/abc',
      mimeType: 'image/jpeg',
      fileSize: 2048,
    })
  })
})
