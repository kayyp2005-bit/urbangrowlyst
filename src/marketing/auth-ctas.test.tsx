import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

import { Navbar } from "@/marketing/components/layout/navbar";
import { Footer } from "@/marketing/components/layout/footer";
import HomePage from "@/app/(marketing)/page";

describe("marketing auth entry points", () => {
  it("shows one Sign in button beside Book a demo in the navbar and no Sign up option", () => {
    const html = renderToStaticMarkup(<Navbar />);
    expect(html).toContain('href="/login"');
    expect(html).toContain("Sign in");
    expect(html).toContain("Book a demo");
    expect(html).not.toContain('href="/signup"');
    expect(html).not.toContain("Sign up");
    expect(html).not.toContain("Log in");
  });

  it("shows one Sign in link in the footer and no Sign up link", () => {
    const html = renderToStaticMarkup(<Footer />);
    const signInLinks = html.match(/href="\/login"/g) ?? [];
    expect(signInLinks.length).toBeGreaterThan(0);
    expect(html).toContain("Sign in");
    expect(html).not.toContain('href="/signup"');
    expect(html).not.toContain("Sign up");
    expect(html).not.toContain("Log in");
  });

  it("does not show Made in Mumbai in the footer", () => {
    const html = renderToStaticMarkup(<Footer />);
    expect(html).not.toContain("Made in Mumbai");
  });

  it("links to WACRM and the WhatsApp Marketing Agent from the main navbar and footer", () => {
    const nav = renderToStaticMarkup(<Navbar />);
    expect(nav).toContain('href="/wacrm"');
    expect(nav).toContain('href="/whatsapp-marketing-agent"');
    const footer = renderToStaticMarkup(<Footer />);
    expect(footer).toContain('href="/wacrm"');
    expect(footer).toContain('href="/whatsapp-marketing-agent"');
  });

  it("shows a Sign in button beside Book a Free Demo in the homepage hero", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain('href="/login"');
    expect(html).toContain("Sign in");
    expect(html).toContain("Book a Free Demo");
    expect(html).not.toContain('href="/signup"');
    expect(html).not.toContain("Sign up");
  });
});
