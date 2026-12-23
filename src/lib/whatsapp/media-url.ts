/**
 * Validation helpers for Meta WhatsApp media IDs and download URLs.
 *
 * `getMediaUrl()` returns a short-lived CDN URL that the server then fetches
 * with the tenant's access token. That URL is outside our control, so it must
 * stay on HTTPS and on Meta-owned hosts before any request is made.
 */

/** Graph API media IDs are opaque identifiers; reject path/query metacharacters. */
export const META_MEDIA_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

const META_MEDIA_HOST_SUFFIXES = [
  'fbsbx.com',
  'fbcdn.net',
  'facebook.com',
  'fb.com',
  'meta.com',
  'whatsapp.com',
  'whatsapp.net',
] as const;

export function isMetaMediaId(value: string): boolean {
  return META_MEDIA_ID_RE.test(value);
}

/**
 * Parse a media URL returned by Meta (or a redirect from it). Only HTTPS URLs
 * on Meta-owned hosts are accepted; embedded credentials and non-default ports
 * are rejected. `baseUrl` resolves relative redirect locations. Returns null
 * for anything not acceptable.
 */
export function parseMetaMediaDownloadUrl(
  rawUrl: string,
  baseUrl?: string
): URL | null {
  let url: URL;
  try {
    url = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  if (url.port) return null;

  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host) return null;
  const allowed = META_MEDIA_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  );
  return allowed ? url : null;
}
