import React from "react"
import { existsSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

const nav = vi.hoisted(() => ({ pathname: "/wa-marketing-agent-draft" }))

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
}))

import WaMarketingAgentDraftPage from "@/app/wa-marketing-agent-draft/page"
import WhereItFitsPage, { metadata as whereItFitsMetadata } from "@/app/wa-marketing-agent-draft/where-it-fits/page"
import ExamplePage, { metadata as exampleMetadata } from "@/app/wa-marketing-agent-draft/example/page"
import HowItWorksPage, { metadata as howItWorksMetadata } from "@/app/wa-marketing-agent-draft/how-it-works/page"
import PricingPage, { metadata as pricingMetadata } from "@/app/wa-marketing-agent-draft/pricing/page"
import FaqPage, { metadata as faqMetadata } from "@/app/wa-marketing-agent-draft/faq/page"
import { MarketingNavbar } from "@/app/wa-marketing-agent-draft/_components/marketing-navbar"
import { MarketingFooter } from "@/app/wa-marketing-agent-draft/_components/marketing-footer"
import { MarketingBrand } from "@/app/wa-marketing-agent-draft/_components/marketing-brand"

const ROOT = process.cwd()
const DRAFT_DIR = join(ROOT, "src/app/wa-marketing-agent-draft")

const ROUTE_FILES = [
  "page.tsx",
  "where-it-fits/page.tsx",
  "example/page.tsx",
  "how-it-works/page.tsx",
  "pricing/page.tsx",
  "faq/page.tsx",
]

const PAGE_URLS = [
  "/wa-marketing-agent-draft",
  "/wa-marketing-agent-draft/where-it-fits",
  "/wa-marketing-agent-draft/example",
  "/wa-marketing-agent-draft/how-it-works",
  "/wa-marketing-agent-draft/pricing",
  "/wa-marketing-agent-draft/faq",
]

const FORBIDDEN_ANCHORS = [
  'href="#pricing"',
  'href="#faq"',
  'href="#where-it-fits"',
  'href="#example"',
  'href="#how-it-works"',
  'href="#what-it-does"',
  'href="#top"',
]

function headingText(html: string): string[] {
  return [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((match) =>
    match[1]
      .replace(/<[^>]+>/g, " ")
      .replace(/&[a-z#0-9]+;/gi, " ")
      .replace(/\s+/g, " ")
      .trim(),
  )
}

function expectNoForbiddenAnchors(html: string) {
  for (const anchor of FORBIDDEN_ANCHORS) {
    expect(html, `unexpected ${anchor}`).not.toContain(anchor)
  }
}

function expectSingleHeading(html: string, expected: string) {
  const headings = headingText(html)
  expect(headings).toHaveLength(1)
  expect(headings[0]).toContain(expected)
}

afterEach(() => {
  nav.pathname = "/wa-marketing-agent-draft"
})

describe("WhatsApp Marketing Agent draft multi-page routes", () => {
  it("has a route file for every WhatsApp Marketing Agent draft page", () => {
    for (const file of ROUTE_FILES) {
      expect(existsSync(join(DRAFT_DIR, file)), `missing ${file}`).toBe(true)
    }
  })

  it("renders the overview with what it does and no pricing table or FAQ", () => {
    const html = renderToStaticMarkup(<WaMarketingAgentDraftPage />)
    expectSingleHeading(html, "Campaigns out. Regulars back.")
    expect(html).toContain("What it does")
    expect(html).toContain('href="/wa-marketing-agent-draft/example"')
    expect(html).toContain("Holiday Trails Travels")
    expect(html).toContain("Hill-station escape")
    expect(html).not.toContain("Brew &amp; Bean")
    expect(html).not.toContain("Filter coffee")
    expect(html).not.toContain("₹15,000")
    expect(html).not.toContain("Draft pricing for review")
    expect(html).not.toContain("Will it spam people?")
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
  })

  it("renders the Where it fits page with links to the other agent pages", () => {
    const html = renderToStaticMarkup(<WhereItFitsPage />)
    expectSingleHeading(html, "One counter. Three jobs.")
    expect(html).toContain('href="/wacrm-draft/gbp-agent"')
    expect(html).toContain('href="/wacrm-draft/wa-agent"')
    expect(html).toContain('href="/wa-marketing-agent-draft/pricing"')
    expect(html).toContain("See the plan")
    expect(html).not.toContain("/wacrm-draft#gbp-agent")
    expect(html).not.toContain("/wacrm-draft#wa-agent")
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(whereItFitsMetadata.title).toEqual({ absolute: "Where it fits | WhatsApp Marketing Agent" })
    expect(typeof whereItFitsMetadata.description).toBe("string")
  })

  it("renders the Example page with the illustrative tours and travel agency campaign", () => {
    const html = renderToStaticMarkup(<ExamplePage />)
    expectSingleHeading(html, "One occasion. One offer. Sent and answered.")
    expect(html).toContain("A long weekend is coming.")
    expect(html).toContain("Holiday Trails Travels")
    expect(html).toContain("Hill-station escape")
    expect(html).toContain("Arjun")
    expect(html).toContain("₹12,999")
    expect(html).toContain("Names, numbers and messages are illustrative.")
    expect(html).not.toContain("Brew &amp; Bean")
    expect(html).not.toContain("Filter coffee")
    expect(html).not.toContain("Riya")
    expect(html).not.toContain("café")
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(exampleMetadata.title).toEqual({ absolute: "Example campaign | WhatsApp Marketing Agent" })
    expect(typeof exampleMetadata.description).toBe("string")
    expect(String(exampleMetadata.description)).toContain("tours and travel agency")
  })

  it("renders the How it works page with the four steps", () => {
    const html = renderToStaticMarkup(<HowItWorksPage />)
    expectSingleHeading(html, "Set up once. Then it runs.")
    expect(html).toContain("We set it up")
    expect(html).toContain("You approve the send")
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(howItWorksMetadata.title).toEqual({ absolute: "How it works | WhatsApp Marketing Agent" })
    expect(typeof howItWorksMetadata.description).toBe("string")
  })

  it("renders the Pricing page with draft prices, what you get and multi-branch card", () => {
    const html = renderToStaticMarkup(<PricingPage />)
    expectSingleHeading(html, "Three agents. Two plans. Priced by term.")
    expect(html).toContain("₹15,000")
    expect(html).toContain("₹25,000")
    expect(html).toContain("₹8,000")
    expect(html).toContain("Draft pricing for review")
    expect(html).toContain("What you get")
    expect(html).toContain("Ask about multi-branch")
    expect(html).toContain('href="/wacrm-draft"')
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(pricingMetadata.title).toEqual({ absolute: "Pricing | WhatsApp Marketing Agent" })
    expect(typeof pricingMetadata.description).toBe("string")
  })

  it("renders the FAQ page with answers", () => {
    const html = renderToStaticMarkup(<FaqPage />)
    expectSingleHeading(html, "Good questions. Plain answers.")
    expect(html).toContain("Will it spam people?")
    expect(html).toContain("How much does it cost?")
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(faqMetadata.title).toEqual({ absolute: "FAQ | WhatsApp Marketing Agent" })
    expect(typeof faqMetadata.description).toBe("string")
  })

  it("gives the navbar real page links and marks only the current page", () => {
    nav.pathname = "/wa-marketing-agent-draft/example"
    const html = renderToStaticMarkup(<MarketingNavbar />)
    for (const url of PAGE_URLS) {
      expect(html).toContain(`href="${url}"`)
    }
    expect(html).toContain('href="/wacrm-draft"')
    expect(html).toContain("GBP Agent + WhatsApp Agent")
    expect(html).not.toContain('href="#')
    const active = [...html.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map((match) => match[0])
    expect(active).toHaveLength(1)
    expect(active[0]).toContain('href="/wa-marketing-agent-draft/example"')
    expect(html).not.toContain(">Top<")
  })

  it("gives the footer real page links and no hash section links", () => {
    const html = renderToStaticMarkup(<MarketingFooter />)
    for (const url of PAGE_URLS) {
      expect(html).toContain(`href="${url}"`)
    }
    expect(html).toContain('href="/wacrm-draft"')
    expect(html).not.toContain('href="#')
    expect(html).toContain("Draft preview for review, not live yet.")
  })

  it("points the brand at the WhatsApp Marketing Agent overview instead of #top", () => {
    const html = renderToStaticMarkup(<MarketingBrand />)
    expect(html).toContain('href="/wa-marketing-agent-draft"')
    expect(html).not.toContain('href="#top"')
    expect(html).toContain('aria-label="Urban Growlyst — WhatsApp Marketing Agent home"')
  })
})
