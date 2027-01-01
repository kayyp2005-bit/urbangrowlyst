import React from "react"
import { existsSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

const nav = vi.hoisted(() => ({ pathname: "/wacrm" }))

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
}))

import WacrmPage from "@/app/wacrm/page"
import GbpAgentPage, { metadata as gbpMetadata } from "@/app/wacrm/gbp-agent/page"
import WaAgentPage, { metadata as waAgentMetadata } from "@/app/wacrm/wa-agent/page"
import WhatsAppMarketingAgentPage, {
  metadata as whatsAppMarketingMetadata,
} from "@/app/wacrm/whatsapp-marketing-agent/page"
import HowItWorksPage, { metadata as howItWorksMetadata } from "@/app/wacrm/how-it-works/page"
import PricingPage, { metadata as pricingMetadata } from "@/app/wacrm/pricing/page"
import FaqPage, { metadata as faqMetadata } from "@/app/wacrm/faq/page"
import { metadata as layoutMetadata } from "@/app/wacrm/layout"
import { WacrmNavbar } from "@/app/wacrm/_components/navbar"
import { WacrmFooter } from "@/app/wacrm/_components/footer"
import { WacrmBrand } from "@/app/wacrm/_components/brand"

const ROOT = process.cwd()
const WACRM_DIR = join(ROOT, "src/app/wacrm")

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
  "/wacrm",
  "/wacrm/gbp-agent",
  "/wacrm/wa-agent",
  "/wacrm/whatsapp-marketing-agent",
  "/wacrm/how-it-works",
  "/wacrm/pricing",
  "/wacrm/faq",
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
const DRAFT_STATUS = /draft preview|draft pricing|not live yet|this draft/i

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
  nav.pathname = "/wacrm"
})

describe("WACRM multi-page routes", () => {
  it("has a route file for every WACRM page and no retired draft folder", () => {
    for (const file of ROUTE_FILES) {
      expect(existsSync(join(WACRM_DIR, file)), `missing ${file}`).toBe(true)
    }
    expect(existsSync(join(ROOT, "src/app/wacrm-draft"))).toBe(false)
  })

  it("is indexable and uses final metadata on every page", () => {
    expect(layoutMetadata.robots).toEqual({ index: true, follow: true })
    expect(layoutMetadata.metadataBase).toBeInstanceOf(URL)
    const metas = [
      ["GBP Agent", gbpMetadata],
      ["WhatsApp Agent", waAgentMetadata],
      ["WhatsApp Marketing Agent", whatsAppMarketingMetadata],
      ["How it works", howItWorksMetadata],
      ["Pricing", pricingMetadata],
      ["FAQ", faqMetadata],
    ] as const
    for (const [name, meta] of metas) {
      expect(meta.robots, `${name} should inherit the layout's indexable robots`).toBeUndefined()
      // "draft" as a verb/noun ("drafts the campaign") is fine; draft-preview wording is not.
      expect(String(meta.description), `${name} description`).not.toMatch(DRAFT_STATUS)
    }
    expect(String(pricingMetadata.description)).toContain("WACRM pricing:")
    expect(String(pricingMetadata.description)).toContain("₹15,000")
  })

  it("renders every page without draft-preview wording or old draft links", () => {
    const pages = [
      WacrmPage,
      GbpAgentPage,
      WaAgentPage,
      WhatsAppMarketingAgentPage,
      HowItWorksPage,
      PricingPage,
      FaqPage,
    ]
    for (const Page of pages) {
      const html = renderToStaticMarkup(<Page />)
      expect(html).not.toMatch(DRAFT_STATUS)
      expect(html).not.toMatch(/wacrm-draft|wa-marketing-agent-draft/)
    }
  })

  it("renders the overview with the three agent summaries and no pricing table", () => {
    const html = renderToStaticMarkup(<WacrmPage />)
    expectSingleHeading(html, "Found on Google. Booked on WhatsApp.")
    expect(html).toContain("Meet the three agents")
    expect(html).toContain("WhatsApp Agent")
    expect(html).toContain("WhatsApp Marketing Agent")
    expect(html).toContain('href="/wacrm/gbp-agent"')
    expect(html).toContain('href="/wacrm/wa-agent"')
    expect(html).toContain('href="/wacrm/whatsapp-marketing-agent"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toContain("₹15,000")
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
  })

  it("uses one consistent gym example across the overview, GBP Agent and WhatsApp Agent artwork", () => {
    const overview = renderToStaticMarkup(<WacrmPage />)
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
    expect(html).toContain('href="/wacrm/wa-agent"')
    expect(html).toContain("Next: the WhatsApp Agent answers them")
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(gbpMetadata.title).toEqual({ absolute: "GBP Agent | WACRM" })
    expect(typeof gbpMetadata.description).toBe("string")
  })

  it("renders the WhatsApp Agent page on its own with a single heading", () => {
    const html = renderToStaticMarkup(<WaAgentPage />)
    expectSingleHeading(html, "Replies fast. Qualifies. Books them in.")
    expect(html).toContain('href="/wacrm/how-it-works"')
    expect(html).toContain("See the handoff in four steps")
    expect(html).toContain('href="/wacrm/whatsapp-marketing-agent"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toMatch(DRAFT_STATUS)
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
    expect(html).toContain('href="/whatsapp-marketing-agent"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(whatsAppMarketingMetadata.title).toEqual({ absolute: "WhatsApp Marketing Agent | WACRM" })
    expect(typeof whatsAppMarketingMetadata.description).toBe("string")
  })

  it("renders the How it works page for all three agents and explains the marketing agent", () => {
    const html = renderToStaticMarkup(<HowItWorksPage />)
    expectSingleHeading(html, "Three agents. One relay.")
    expect(html).not.toContain("Two agents")
    expect(html).not.toContain("both agents")
    expect(html).toContain("We set up all three agents")
    expect(html).toContain("The GBP Agent gets you found")
    expect(html).toContain("The WhatsApp Agent takes the chat")
    expect(html).toContain("The booking lands with you")
    expect(html).toContain("The WhatsApp Marketing Agent brings regulars back")
    // How the marketing agent works: occasion, draft, audience, approval, send, replies.
    expect(html).toContain("a festival, a long weekend, a slow weekday, or regulars who have not been in for a while")
    expect(html).toContain("drafts an offer in your voice")
    expect(html).toContain("picks the right customers from your WACRM contacts")
    expect(html).toContain("waits for your approval")
    expect(html).toContain("Meta-approved WhatsApp template")
    expect(html).toContain("Every reply lands in your WACRM inbox")
    expect(html.match(/<li\b/g)).toHaveLength(5)
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(howItWorksMetadata.title).toEqual({ absolute: "How it works | WACRM" })
    expect(typeof howItWorksMetadata.description).toBe("string")
    expect(String(howItWorksMetadata.description)).toContain("WhatsApp Marketing Agent")
  })

  it("renders the Pricing page with final prices, multi-branch card and note", () => {
    const html = renderToStaticMarkup(<PricingPage />)
    expectSingleHeading(html, "Three agents. Two plans. Priced by term.")
    expect(html).toContain("WhatsApp Agent + WhatsApp Marketing Agent")
    expect(html).toContain("₹15,000")
    expect(html).toContain("₹25,000")
    expect(html).toContain("₹8,000")
    expect(html).toContain("exclusive of GST")
    expect(html).not.toContain("Draft pricing for review")
    expect(html).toContain("Ask about multi-branch")
    expect(html).toContain('href="/wacrm/whatsapp-marketing-agent"')
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toMatch(DRAFT_STATUS)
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
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(faqMetadata.title).toEqual({ absolute: "FAQ | WACRM" })
    expect(typeof faqMetadata.description).toBe("string")
  })

  it("gives the navbar real page links and marks only the current page", () => {
    nav.pathname = "/wacrm/pricing"
    const html = renderToStaticMarkup(<WacrmNavbar />)
    for (const url of PAGE_URLS) {
      expect(html).toContain(`href="${url}"`)
    }
    expect(html).toContain("WhatsApp Agent")
    expect(html).toContain("WhatsApp Marketing Agent")
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toContain('href="#')
    const active = [...html.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map((match) => match[0])
    expect(active).toHaveLength(1)
    expect(active[0]).toContain('href="/wacrm/pricing"')
    expect(html).not.toContain(">Top<")
  })

  it("highlights WhatsApp Marketing Agent on the standalone product pages", () => {
    nav.pathname = "/whatsapp-marketing-agent/example"
    const html = renderToStaticMarkup(<WacrmNavbar />)
    const active = [...html.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map((match) => match[0])
    expect(active).toHaveLength(1)
    expect(active[0]).toContain('href="/wacrm/whatsapp-marketing-agent"')
  })

  it("shows a Sign in button in the compact header next to the menu toggle", () => {
    const html = renderToStaticMarkup(<WacrmNavbar />)
    const compactHeader = /<div class="flex items-center xl:hidden">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ""
    expect(compactHeader).toContain('href="/login"')
    expect(compactHeader).toContain(">Sign in</a>")
    expect(compactHeader.indexOf('href="/login"')).toBeLessThan(
      compactHeader.indexOf('aria-controls="wacrm-mobile-menu"'),
    )
    expect(html.match(/href="\/login"/g)).toHaveLength(2)
  })

  it("gives the footer real page links and no hash section links", () => {
    const html = renderToStaticMarkup(<WacrmFooter />)
    for (const url of PAGE_URLS) {
      expect(html).toContain(`href="${url}"`)
    }
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toContain('href="#')
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("All rights reserved.")
  })

  it("leaves the main-site product links column out of the footer", () => {
    const html = renderToStaticMarkup(<WacrmFooter />)
    expect(html).not.toContain(">Urban Growlyst<")
    expect(html).not.toContain(">Urban Growlyst home<")
    expect(html).not.toContain('href="/"')
    for (const path of ["/ai-review-tool", "/loyalty-program", "/how-it-works", "/use-cases", "/pricing"]) {
      expect(html).not.toContain(`href="${path}"`)
    }
    expect(html).toContain(">Explore<")
    expect(html).toContain(">Talk to us<")
    expect(html).not.toContain("Made in Mumbai")
  })

  it("points the brand at the WACRM overview instead of #top", () => {
    const html = renderToStaticMarkup(<WacrmBrand />)
    expect(html).toContain('href="/wacrm"')
    expect(html).not.toContain('href="#top"')
    expect(html).toContain('aria-label="Urban Growlyst — WACRM home"')
  })
})
