import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

const MARKETING_ROUTES = [
  "",
  "how-it-works",
  "ai-review-tool",
  "loyalty-program",
  "pricing",
  "use-cases",
  "faq",
  "book-a-demo",
  "privacy",
  "terms",
];

const PRODUCT_ROUTES = [
  "wacrm",
  "wacrm/gbp-agent",
  "wacrm/wa-agent",
  "wacrm/whatsapp-marketing-agent",
  "wacrm/how-it-works",
  "wacrm/pricing",
  "wacrm/faq",
  "whatsapp-marketing-agent",
  "whatsapp-marketing-agent/where-it-fits",
  "whatsapp-marketing-agent/example",
  "whatsapp-marketing-agent/how-it-works",
  "whatsapp-marketing-agent/pricing",
  "whatsapp-marketing-agent/faq",
];

function walk(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx|css)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) acc.push(full);
  }
  return acc;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("merged marketing route wiring", () => {
  it("serves the 10 marketing pages from the (marketing) route group and removes the root dashboard redirect", () => {
    for (const route of MARKETING_ROUTES) {
      expect(existsSync(join(SRC, "app", "(marketing)", route, "page.tsx"))).toBe(true);
    }
    expect(existsSync(join(SRC, "app", "(marketing)", "layout.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "(marketing)", "template.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "robots.ts"))).toBe(true);
    expect(existsSync(join(SRC, "app", "sitemap.ts"))).toBe(true);
    expect(existsSync(join(SRC, "app", "not-found.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "(marketing)", "not-found.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "(marketing)", "[...not-found]", "page.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "(marketing)", "[...not-found]", "layout.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "page.tsx"))).toBe(false);
  });

  it("routes unmatched URLs into the marketing not-found boundary instead of the root one", async () => {
    const catchAll = readFileSync(join(SRC, "app", "(marketing)", "[...not-found]", "page.tsx"), "utf8");
    expect(catchAll).toMatch(/from ["']next\/navigation["']/);
    expect(catchAll).toMatch(/\bnotFound\(\)/);

    vi.doMock("next/navigation", () => ({
      notFound: () => {
        throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
      },
    }));
    try {
      const { default: CatchAllNotFound } = await import("@/app/(marketing)/[...not-found]/page");
      expect(() => CatchAllNotFound()).toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    } finally {
      vi.doUnmock("next/navigation");
    }
  });

  it("keeps the CRM auth and dashboard routes in place", () => {
    for (const file of [
      "(auth)/login/page.tsx",
      "(auth)/signup/page.tsx",
      "(auth)/forgot-password/page.tsx",
      "(auth)/reset-password/page.tsx",
      "(dashboard)/dashboard/page.tsx",
      "(dashboard)/inbox/page.tsx",
    ]) {
      expect(existsSync(join(SRC, "app", file))).toBe(true);
    }
  });

  it("copied marketing files contain no CRM dark utilities, react-icons imports, legacy aliases, or the old .com domain", () => {
    const files = [
      ...walk(join(SRC, "marketing")),
      ...walk(join(SRC, "app", "(marketing)")),
      join(SRC, "app", "not-found.tsx"),
    ];
    expect(files.length).toBeGreaterThan(25);

    for (const file of files) {
      const text = readFileSync(file, "utf8");
      const name = relative(ROOT, file);
      expect(text, `${name} imports react-icons`).not.toContain("react-icons");
      expect(text, `${name} has a dark: utility`).not.toMatch(/(?<![a-z-])dark:/);
      expect(text, `${name} uses a legacy import alias`).not.toMatch(
        /["']@\/(components|lib|src\/config|app\/actions)\//,
      );
      expect(text, `${name} still references urbangrowlyst.com`).not.toMatch(/urbangrowlyst\.com/i);
    }
  });

  it("scopes landing CSS under .marketing-site and leaves CRM theming blocks intact", () => {
    const css = readFileSync(join(SRC, "app", "globals.css"), "utf8");
    expect(css).toMatch(/html\[data-mode="dark"\]\s*\{/);
    expect(css).toMatch(/html\[data-theme="tomato"\]\s*\{/);
    expect(css).toMatch(/\.marketing-site\s*\{[^}]*--paper:\s*#f3ebdb/);
    expect(css).toMatch(/\.marketing-site\.grain::after/);
    expect(css).not.toMatch(
      /@utility\s+(?:display-tight|label|rule-ink|ledger-lines|dot-grid|ledger-dots|stamp|btn-primary|btn-ghost|paper-card|cut-line|marquee-track|stamp-press)\b/,
    );
  });
});

describe("merged SEO routes", () => {
  it("sitemap lists the 10 marketing pages and 13 product pages on https://urbangrowlyst.in", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.resetModules();
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(23);
    expect([...urls].sort()).toEqual(
      [...MARKETING_ROUTES, ...PRODUCT_ROUTES]
        .map((route) => `https://urbangrowlyst.in${route ? `/${route}` : ""}`)
        .sort(),
    );
  });

  it("replaces the retired draft folders with the final product routes", () => {
    expect(existsSync(join(SRC, "app", "wacrm", "page.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "whatsapp-marketing-agent", "page.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "wacrm-draft"))).toBe(false);
    expect(existsSync(join(SRC, "app", "wa-marketing-agent-draft"))).toBe(false);
  });

  it("permanently redirects the retired draft addresses to the final product pages", () => {
    const config = readFileSync(join(ROOT, "next.config.ts"), "utf8");
    for (const [source, destination] of [
      ["/wacrm-draft", "/wacrm"],
      ["/wacrm-draft/:path*", "/wacrm/:path*"],
      ["/wa-marketing-agent-draft", "/whatsapp-marketing-agent"],
      ["/wa-marketing-agent-draft/:path*", "/whatsapp-marketing-agent/:path*"],
    ]) {
      expect(config).toContain(`source: "${source}"`);
      expect(config).toContain(`destination: "${destination}"`);
    }
  });

  it("robots points crawlers at the .in sitemap and host", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.resetModules();
    const { default: robots } = await import("@/app/robots");
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://urbangrowlyst.in/sitemap.xml",
      host: "https://urbangrowlyst.in",
    });
  });
});
