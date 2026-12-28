// ============================================================
// Invite-link base URL resolution.
//
// Resolution order, first match wins:
//
//   1. `NEXT_PUBLIC_SITE_URL` — admin's explicit config. Trumps
//      everything; if you set this, that's where links point.
//   2. `X-Forwarded-Host` (+ `X-Forwarded-Proto`) — set by reverse
//      proxies in front of the app. This is what makes invite links
//      Just Work in production without an env var.
//   3. `Host` header + the protocol the request arrived on — bare
//      deployments without a proxy.
//   4. A safe last resort:
//      - With `ALLOWED_INVITE_HOSTS` configured but neither request
//        host allowed, use the first allowed host over https.
//      - With no Host header at all, use the request origin.
//      No link ever falls back to an unrelated external site.
//
// `ALLOWED_INVITE_HOSTS` (comma-separated hostnames) is the
// defense-in-depth against a crafted Host header on a bare deployment.
// ============================================================

function parseAllowedHosts(): readonly string[] | null {
  const raw = process.env.ALLOWED_INVITE_HOSTS?.trim();
  if (!raw) return null;
  const list = raw
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return list.length > 0 ? list : null;
}

function isHostAllowed(
  hostname: string,
  allowList: readonly string[] | null,
): boolean {
  if (!allowList) return true; // No allow-list → permissive (legacy behavior).
  return allowList.includes(hostname.toLowerCase());
}

function firstHeaderValue(value: string | null): string | undefined {
  return value?.split(",")[0]?.trim() || undefined;
}

function normalizedProto(value: string | undefined): string {
  return value?.toLowerCase() === "http" ? "http" : "https";
}

export function resolveInviteBaseUrl(request: Request): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const allowList = parseAllowedHosts();
  const forwardedHost = firstHeaderValue(
    request.headers.get("x-forwarded-host"),
  );
  const forwardedProto = firstHeaderValue(
    request.headers.get("x-forwarded-proto"),
  );
  if (forwardedHost && isHostAllowed(forwardedHost, allowList)) {
    return `${normalizedProto(forwardedProto)}://${forwardedHost}`;
  }

  const host = request.headers.get("host")?.trim();
  if (host && isHostAllowed(host, allowList)) {
    // The protocol on `request.url` is whatever the framework saw —
    // reliable for bare deployments where no proxy is rewriting it.
    const reqProto = new URL(request.url).protocol.replace(":", "");
    return `${reqProto}://${host}`;
  }

  if (allowList) {
    if (forwardedHost || host) {
      console.warn(
        "[POST /api/account/invitations] rejected non-allow-listed host:",
        { forwardedHost, host, allowList },
      );
    } else {
      console.warn(
        "[POST /api/account/invitations] could not derive invite host from request; using first allowed host",
      );
    }
    return `https://${allowList[0]}`;
  }

  // No Host header at all (essentially impossible from a real browser)
  // and no allow-list to consult: use the origin the framework saw.
  console.warn(
    "[POST /api/account/invitations] could not derive invite host from request; using request origin",
  );
  return new URL(request.url).origin;
}
