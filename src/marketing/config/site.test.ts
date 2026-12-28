import { afterEach, describe, expect, it, vi } from "vitest";

const ENV_KEY = "NEXT_PUBLIC_SITE_URL";

async function loadSiteConfig() {
  vi.resetModules();
  const mod = await import("./site");
  return mod.siteConfig;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("marketing siteConfig", () => {
  it("defaults the public site URL to https://urbangrowlyst.in", async () => {
    vi.stubEnv(ENV_KEY, "");
    const { url } = await loadSiteConfig();
    expect(url).toBe("https://urbangrowlyst.in");
  });

  it("uses NEXT_PUBLIC_SITE_URL when set and strips trailing slashes", async () => {
    vi.stubEnv(ENV_KEY, "https://staging.urbangrowlyst.in///");
    const { url } = await loadSiteConfig();
    expect(url).toBe("https://staging.urbangrowlyst.in");
  });
});
