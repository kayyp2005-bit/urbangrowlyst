import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveInviteBaseUrl } from "./invite-base-url";

const ENV_KEYS = ["NEXT_PUBLIC_SITE_URL", "ALLOWED_INVITE_HOSTS"] as const;
let originalEnv: Record<string, string | undefined>;
let warnSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  originalEnv = {};
  for (const key of ENV_KEYS) {
    originalEnv[key] = process.env[key];
    delete process.env[key];
  }
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
  warnSpy.mockRestore();
});

function request(url: string, headers: Record<string, string> = {}): Request {
  return new Request(url, { headers });
}

describe("resolveInviteBaseUrl", () => {
  it("uses NEXT_PUBLIC_SITE_URL first and strips trailing slashes", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://crm.urbangrowlyst.example///";
    process.env.ALLOWED_INVITE_HOSTS = "other.example";

    const base = resolveInviteBaseUrl(
      request("https://ignored.example/api/account/invitations", {
        host: "ignored.example",
        "x-forwarded-host": "also-ignored.example",
      }),
    );

    expect(base).toBe("https://crm.urbangrowlyst.example");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("uses the first X-Forwarded-Host and normalizes the forwarded protocol", () => {
    process.env.ALLOWED_INVITE_HOSTS = "crm.urbangrowlyst.example";

    const base = resolveInviteBaseUrl(
      request("https://internal.example/api/account/invitations", {
        "x-forwarded-host": "crm.urbangrowlyst.example, proxy.internal",
        "x-forwarded-proto": "http, https",
      }),
    );

    expect(base).toBe("http://crm.urbangrowlyst.example");
  });

  it("falls back to https when X-Forwarded-Proto is missing or unknown", () => {
    for (const proto of [undefined, "javascript"]) {
      const headers: Record<string, string> = {
        "x-forwarded-host": "crm.urbangrowlyst.example",
      };
      if (proto) headers["x-forwarded-proto"] = proto;

      expect(
        resolveInviteBaseUrl(
          request("https://internal.example/api/account/invitations", headers),
        ),
      ).toBe("https://crm.urbangrowlyst.example");
    }
  });

  it("uses the Host header and request protocol when no proxy headers are set", () => {
    const base = resolveInviteBaseUrl(
      request("http://crm.urbangrowlyst.example/api/account/invitations", {
        host: "crm.urbangrowlyst.example",
      }),
    );

    expect(base).toBe("http://crm.urbangrowlyst.example");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("derives the request origin when no Host header is present", () => {
    const base = resolveInviteBaseUrl(
      request("https://fallback.urbangrowlyst.example/api/account/invitations"),
    );

    expect(base).toBe("https://fallback.urbangrowlyst.example");
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("using request origin"),
    );
  });

  it("rejects a non-allow-listed host and falls back to the first allowed host", () => {
    process.env.ALLOWED_INVITE_HOSTS =
      "crm.urbangrowlyst.example, admin.urbangrowlyst.example";

    const base = resolveInviteBaseUrl(
      request("https://crm.urbangrowlyst.example/api/account/invitations", {
        "x-forwarded-host": "phishing.example",
        "x-forwarded-proto": "http",
      }),
    );

    expect(base).toBe("https://crm.urbangrowlyst.example");
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("rejected non-allow-listed host"),
      expect.objectContaining({ forwardedHost: "phishing.example" }),
    );
  });

  it("also rejects a non-allow-listed Host header", () => {
    process.env.ALLOWED_INVITE_HOSTS = "crm.urbangrowlyst.example";

    const base = resolveInviteBaseUrl(
      request("https://phishing.example/api/account/invitations", {
        host: "phishing.example",
      }),
    );

    expect(base).toBe("https://crm.urbangrowlyst.example");
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("rejected non-allow-listed host"),
      expect.objectContaining({ host: "phishing.example" }),
    );
  });
});
