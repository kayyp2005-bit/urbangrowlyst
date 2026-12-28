import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("./marketing-fonts", () => ({
  marketingFontVariables: "font-shoulders-test font-karla-test font-spline-test",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

import { MarketingShell } from "./marketing-shell";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("MarketingShell", () => {
  it("renders landing chrome, skip link, and font variables inside the marketing scope", () => {
    const html = renderToStaticMarkup(
      <MarketingShell>
        <p>Hello shop</p>
      </MarketingShell>,
    );
    expect(html).toContain('class="marketing-site grain');
    expect(html).toContain("font-shoulders-test");
    expect(html).toContain("font-karla-test");
    expect(html).toContain("font-spline-test");
    expect(html).toContain('href="#main"');
    expect(html).toContain("Skip to content");
    expect(html).toContain('<main id="main"');
    expect(html).toContain("Hello shop");
    expect(html).toContain("The shop");
    expect(html).toContain("Book a demo");
  });

  it("exports indexable metadata for the marketing route group", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.resetModules();
    const { metadata } = await import("@/app/(marketing)/layout");
    expect(metadata.metadataBase?.toString()).toBe("https://urbangrowlyst.in/");
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.title).toEqual({
      absolute: "Urban Growlyst | Turn Google searches into loyal customers",
      template: "%s | Urban Growlyst",
    });
    expect(metadata.icons).toMatchObject({ apple: "/apple-icon.png" });
  });
});

describe("branded 404", () => {
  it("renders the Urban Growlyst 404 inside the marketing layout and is noindex", async () => {
    const { default: NotFound } = await import("@/app/(marketing)/not-found");
    const { default: MarketingLayout } = await import("@/app/(marketing)/layout");
    const { default: CatchAllLayout, metadata } = await import("@/app/(marketing)/[...not-found]/layout");
    expect(metadata.title).toEqual({ absolute: "Page not found | Urban Growlyst" });
    expect(metadata.description).toBe("Sorry, we couldn't find that page.");
    // Clears the marketing layout's index/follow; Next injects noindex for 404s.
    expect(metadata.robots).toBeNull();
    expect(renderToStaticMarkup(<CatchAllLayout><p>Catch-all child</p></CatchAllLayout>)).toBe("<p>Catch-all child</p>");

    const bare = renderToStaticMarkup(<NotFound />);
    expect(bare).toContain("This page took a different route.");
    expect(bare).toContain("Back to the shopfront");
    expect(bare).toContain('href="/pricing"');
    expect(bare).not.toContain("marketing-site grain");

    const html = renderToStaticMarkup(
      <MarketingLayout>
        <NotFound />
      </MarketingLayout>,
    );
    expect(html.match(/class="marketing-site grain/g)).toHaveLength(1);
    expect(html).toContain("This page took a different route.");
    expect(html).toContain("Back to the shopfront");
    expect(html).toContain('href="/pricing"');
  });

  it("keeps the root not-found free of the marketing client shell", async () => {
    const source = readFileSync(join(process.cwd(), "src/app/not-found.tsx"), "utf8");
    expect(source).not.toMatch(/@\/marketing\/|framer-motion|marketing-shell|floating-actions|navbar/);

    const { default: RootNotFound } = await import("@/app/not-found");
    const html = renderToStaticMarkup(<RootNotFound />);
    expect(html).not.toContain("marketing-site grain");
    expect(html).not.toContain("This page took a different route.");
    expect(html).toContain("Page not found");
    expect(html).toContain('href="/"');
  });
});
