import React from "react"
import { existsSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

const nav = vi.hoisted(() => ({ pathname: "/wacrm-draft" }))

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
}))

import WacrmDraftPage from "@/app/wacrm-draft/page"
import GbpAgentPage, { metadata as gbpMetadata } from "@/app/wacrm-draft/gbp-agent/page"
import WaAgentPage, { metadata as waAgentMetadata } from "@/app/wacrm-draft/wa-agent/page"
import WhatsAppMarketingAgentPage, {
  metadata as whatsAppMarketingMetadata,
} from "@/app/wacrm-draft/whatsapp-marketing-agent/page"
import HowItWorksPage, { metadata as howItWorksMetadata } from "@/app/wacrm-draft/how-it-works/page"
import PricingPage, { metadata as pricingMetadata } from "@/app/wacrm-draft/pricing/page"
import FaqPage, { metadata as faqMetadata } from "@/app/wacrm-draft/faq/page"
import { DraftNavbar } from "@/app/wacrm-draft/_components/draft-navbar"
import { DraftFooter } from "@/app/wacrm-draft/_components/draft-footer"
import { DraftBrand } from "@/app/wacrm-draft/_components/draft-brand"

const ROOT = process.cwd()
const DRAFT_DIR = join(ROOT, "src/app/wacrm-draft")

const ROUTE_FILES = [
  "page.tsx",
  "gbp-agent/page.tsx",
  "wa-agent/page.tsx",
  "whatsapp-marketing-agent/page.tsx",
  "how-it-works/page.tsx",
  "pricing/page.tsx",
  "faq/page.tsx",
]

const PAGE_URLS = [
  "/wacrm-draft",
  "/wacrm-draft/gbp-agent",
  "/wacrm-draft/wa-agent",
  "/wacrm-draft/whatsapp-marketing-agent",
  "/wacrm-draft/how-it-works",
  "/wacrm-draft/pricing",
  "/wacrm-draft/faq",
]

const FORBIDDEN_ANCHORS = [
  'href="#pricing"',
  'href="#faq"',
  'href="#gbp-agent"',
  'href="#wa-agent"',
  'href="#how-it-works"',
  'href="#what-it-does"',
  'href="#example"',
  'href="#top"',
]

const ABBREVIATED_AGENT = /\bWA (?:Marketing )?Agent\b/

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
  nav.pathname = "/wacrm-draft"
})

describe("WACRM draft multi-page routes", () => {
  it("has a route file for every WACRM draft page", () => {
    for (const file of ROUTE_FILES) {
      expect(existsSync(join(DRAFT_DIR, file)), `missing ${file}`).toBe(true)
    }
  })

  it("renders the overview with the three agent summaries and no pricing table", () => {
    const html = renderToStaticMarkup(<WacrmDraftPage />)
    expectSingleHeading(html, "Found on Google. Booked on WhatsApp.")
    expect(html).toContain("Meet the three agents")
    expect(html).toContain("WhatsApp Agent")
    expect(html).toContain("WhatsApp Marketing Agent")
    expect(html).toContain('href="/wacrm-draft/gbp-agent"')
    expect(html).toContain('href="/wacrm-draft/wa-agent"')
    expect(html).toContain('href="/wacrm-draft/whatsapp-marketing-agent"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toContain("₹15,000")
    expect(html).not.toContain("Draft pricing for review")
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
  })

  it("uses one consistent gym example across the overview, GBP Agent and WhatsApp Agent artwork", () => {
    const overview = renderToStaticMarkup(<WacrmDraftPage />)
    const gbp = renderToStaticMarkup(<GbpAgentPage />)
    const wa = renderToStaticMarkup(<WaAgentPage />)
    const cafeCopy = /Brew &amp; Bean|Brew & Bean|best café near me|Table for 4|nut allergy|for the kitchen|Café · Bandra/i

    for (const [name, html] of [
      ["overview", overview],
      ["GBP Agent", gbp],
      ["WhatsApp Agent", wa],
    ] as const) {
      expect(html, name).toContain("Iron &amp; Oak Gym")
      expect(html, name).toContain("Example")
      expect(html, name).not.toMatch(cafeCopy)
    }
    expect(overview).toContain("best gym near me")
    expect(overview).toContain("trial session")
    expect(overview).toContain("Lead saved · Trial session · Tomorrow 7 am")
    expect(gbp).toContain("Gym · Bandra West, Mumbai")
    expect(wa).toContain("Trial session")
    expect(wa).toContain("Tomorrow, 7 am")
    expect(wa).toContain("trainer")
  })

  it("renders the GBP Agent page on its own with a single heading", () => {
    const html = renderToStaticMarkup(<GbpAgentPage />)
    expectSingleHeading(html, "Be found by the people already looking.")
    expect(html).toContain('href="/wacrm-draft/wa-agent"')
    expect(html).toContain("Next: the WhatsApp Agent answers them")
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(gbpMetadata.title).toEqual({ absolute: "GBP Agent | WACRM" })
    expect(typeof gbpMetadata.description).toBe("string")
  })

  it("renders the WhatsApp Agent page on its own with a single heading", () => {
    const html = renderToStaticMarkup(<WaAgentPage />)
    expectSingleHeading(html, "Replies fast. Qualifies. Books them in.")
    expect(html).toContain('href="/wacrm-draft/how-it-works"')
    expect(html).toContain("See the handoff in four steps")
    expect(html).toContain('href="/wacrm-draft/whatsapp-marketing-agent"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(waAgentMetadata.title).toEqual({ absolute: "WhatsApp Agent | WACRM" })
    expect(typeof waAgentMetadata.description).toBe("string")
  })

  it("renders the WhatsApp Marketing Agent page on its own with what it does", () => {
    const html = renderToStaticMarkup(<WhatsAppMarketingAgentPage />)
    expectSingleHeading(html, "Campaigns out. Regulars back.")
    expect(html).toContain("What it does")
    expect(html).toContain("Finds the occasion")
    expect(html).toContain("Writes the campaign")
    expect(html).toContain("Picks the right customers")
    expect(html).toContain("Sends offers and brochures")
    expect(html).toContain("Sends reminders and follow-ups")
    expect(html).toContain("Tracks it and hands over")
    expect(html).toContain("Holiday Trails Travels")
    expect(html).toContain("Hill-station escape")
    expect(html).toContain("Example")
    expect(html).toContain('href="/wa-marketing-agent-draft"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(whatsAppMarketingMetadata.title).toEqual({ absolute: "WhatsApp Marketing Agent | WACRM" })
    expect(typeof whatsAppMarketingMetadata.description).toBe("string")
  })

  it("renders the How it works page on its own with a single heading", () => {
    const html = renderToStaticMarkup(<HowItWorksPage />)
    expectSingleHeading(html, "Two agents. One relay.")
    expect(html).toContain("We set up both agents")
    expect(html).toContain("The WhatsApp Agent takes the chat")
    expect(html).toContain("The booking lands with you")
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(howItWorksMetadata.title).toEqual({ absolute: "How it works | WACRM" })
    expect(typeof howItWorksMetadata.description).toBe("string")
  })

  it("renders the Pricing page with draft prices, multi-branch card and note", () => {
    const html = renderToStaticMarkup(<PricingPage />)
    expectSingleHeading(html, "Three agents. Two plans. Priced by term.")
    expect(html).toContain("WhatsApp Agent + WhatsApp Marketing Agent")
    expect(html).toContain("₹15,000")
    expect(html).toContain("₹25,000")
    expect(html).toContain("₹8,000")
    expect(html).toContain("Draft pricing for review")
    expect(html).toContain("Ask about multi-branch")
    expect(html).toContain('href="/wacrm-draft/whatsapp-marketing-agent"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(pricingMetadata.title).toEqual({ absolute: "Pricing | WACRM" })
    expect(typeof pricingMetadata.description).toBe("string")
  })

  it("renders the FAQ page with a single heading and answers", () => {
    const html = renderToStaticMarkup(<FaqPage />)
    expectSingleHeading(html, "Good questions. Plain answers.")
    expect(html).toContain("What is WACRM?")
    expect(html).toContain("What does the WhatsApp Agent do when someone messages?")
    expect(html).toContain("How long does setup take?")
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(faqMetadata.title).toEqual({ absolute: "FAQ | WACRM" })
    expect(typeof faqMetadata.description).toBe("string")
  })

  it("gives the navbar real page links and marks only the current page", () => {
    nav.pathname = "/wacrm-draft/pricing"
    const html = renderToStaticMarkup(<DraftNavbar />)
    for (const url of PAGE_URLS) {
      expect(html).toContain(`href="${url}"`)
    }
    expect(html).toContain("WhatsApp Agent")
    expect(html).toContain("WhatsApp Marketing Agent")
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toContain('href="#')
    const active = [...html.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map((match) => match[0])
    expect(active).toHaveLength(1)
    expect(active[0]).toContain('href="/wacrm-draft/pricing"')
    expect(html).not.toContain(">Top<")
  })

  it("gives the footer real page links and no hash section links", () => {
    const html = renderToStaticMarkup(<DraftFooter />)
    for (const url of PAGE_URLS) {
      expect(html).toContain(`href="${url}"`)
    }
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toContain('href="#')
    expect(html).toContain("Draft preview for review, not live yet.")
  })

  it("points the brand at the WACRM overview instead of #top", () => {
    const html = renderToStaticMarkup(<DraftBrand />)
    expect(html).toContain('href="/wacrm-draft"')
    expect(html).not.toContain('href="#top"')
    expect(html).toContain('aria-label="Urban Growlyst — WACRM home"')
  })
})
