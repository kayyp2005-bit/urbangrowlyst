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
  it("shows Log in and Sign up beside Book a demo in the desktop navbar", () => {
    const html = renderToStaticMarkup(<Navbar />);
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/signup"');
    expect(html).toContain("Log in");
    expect(html).toContain("Sign up");
    expect(html).toContain("Book a demo");
  });

  it("shows Log in and Sign up links in the footer", () => {
    const html = renderToStaticMarkup(<Footer />);
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/signup"');
    expect(html).toContain("Log in");
    expect(html).toContain("Sign up");
  });

  it("shows a Sign up button beside Book a Free Demo in the homepage hero", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain('href="/signup"');
    expect(html).toContain("Sign up");
    expect(html).toContain("Book a Free Demo");
  });
});
