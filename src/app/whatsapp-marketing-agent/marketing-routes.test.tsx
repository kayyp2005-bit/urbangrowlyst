import React from "react"
import { existsSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

const nav = vi.hoisted(() => ({ pathname: "/whatsapp-marketing-agent" }))

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
}))

import WhatsAppMarketingAgentPage from "@/app/whatsapp-marketing-agent/page"
import WhereItFitsPage, { metadata as whereItFitsMetadata } from "@/app/whatsapp-marketing-agent/where-it-fits/page"
import ExamplePage, { metadata as exampleMetadata } from "@/app/whatsapp-marketing-agent/example/page"
import HowItWorksPage, { metadata as howItWorksMetadata } from "@/app/whatsapp-marketing-agent/how-it-works/page"
import PricingPage, { metadata as pricingMetadata } from "@/app/whatsapp-marketing-agent/pricing/page"
import FaqPage, { metadata as faqMetadata } from "@/app/whatsapp-marketing-agent/faq/page"
import WhatsAppMarketingAgentLayout, {
  metadata as layoutMetadata,
} from "@/app/whatsapp-marketing-agent/layout"
import { MarketingFooter } from "@/app/whatsapp-marketing-agent/_components/marketing-footer"
import { MarketingBrand } from "@/app/whatsapp-marketing-agent/_components/marketing-brand"

const ROOT = process.cwd()
const PRODUCT_DIR = join(ROOT, "src/app/whatsapp-marketing-agent")

const ROUTE_FILES = [
  "page.tsx",
  "where-it-fits/page.tsx",
  "example/page.tsx",
  "how-it-works/page.tsx",
  "pricing/page.tsx",
  "faq/page.tsx",
]

const PAGE_URLS = [
  "/whatsapp-marketing-agent",
  "/whatsapp-marketing-agent/where-it-fits",
  "/whatsapp-marketing-agent/example",
  "/whatsapp-marketing-agent/how-it-works",
  "/whatsapp-marketing-agent/pricing",
  "/whatsapp-marketing-agent/faq",
]

const WACRM_MENU_URLS = [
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
  'href="#where-it-fits"',
  'href="#example"',
  'href="#how-it-works"',
  'href="#what-it-does"',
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
  nav.pathname = "/whatsapp-marketing-agent"
})

describe("WhatsApp Marketing Agent multi-page routes", () => {
  it("has a route file for every WhatsApp Marketing Agent page and no retired draft folder", () => {
    for (const file of ROUTE_FILES) {
      expect(existsSync(join(PRODUCT_DIR, file)), `missing ${file}`).toBe(true)
    }
    expect(existsSync(join(ROOT, "src/app/wa-marketing-agent-draft"))).toBe(false)
    expect(existsSync(join(PRODUCT_DIR, "_components", "marketing-navbar.tsx"))).toBe(false)
  })

  it("is indexable and uses final metadata on every page", () => {
    expect(layoutMetadata.robots).toEqual({ index: true, follow: true })
    expect(layoutMetadata.metadataBase).toBeInstanceOf(URL)
    const metas = [
      ["Where it fits", whereItFitsMetadata],
      ["Example campaign", exampleMetadata],
      ["How it works", howItWorksMetadata],
      ["Pricing", pricingMetadata],
      ["FAQ", faqMetadata],
    ] as const
    for (const [name, meta] of metas) {
      expect(meta.robots, `${name} should inherit the layout's indexable robots`).toBeUndefined()
      // "draft" as a verb/noun ("a draft offer") is fine; draft-preview wording is not.
      expect(String(meta.description), `${name} description`).not.toMatch(DRAFT_STATUS)
    }
    expect(String(pricingMetadata.description)).toContain("WACRM pricing:")
    expect(String(pricingMetadata.description)).toContain("₹8,000")
  })

  it("renders every page without draft-preview wording or old draft links", () => {
    const pages = [WhatsAppMarketingAgentPage, WhereItFitsPage, ExamplePage, HowItWorksPage, PricingPage, FaqPage]
    for (const Page of pages) {
      const html = renderToStaticMarkup(<Page />)
      expect(html).not.toMatch(DRAFT_STATUS)
      expect(html).not.toMatch(/wacrm-draft|wa-marketing-agent-draft/)
    }
  })

  it("renders the overview with what it does and no pricing table or FAQ", () => {
    const html = renderToStaticMarkup(<WhatsAppMarketingAgentPage />)
    expectSingleHeading(html, "Campaigns out. Regulars back.")
    expect(html).toContain("What it does")
    expect(html).toContain('href="/whatsapp-marketing-agent/example"')
    expect(html).toContain("Holiday Trails Travels")
    expect(html).toContain("Hill-station escape")
    expect(html).not.toContain("Brew &amp; Bean")
    expect(html).not.toContain("Filter coffee")
    expect(html).not.toContain("₹15,000")
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).not.toContain("Will it spam people?")
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
  })

  it("renders the Where it fits page with links to the other agent pages", () => {
    const html = renderToStaticMarkup(<WhereItFitsPage />)
    expectSingleHeading(html, "One counter. Three jobs.")
    expect(html).toContain('href="/wacrm/gbp-agent"')
    expect(html).toContain('href="/wacrm/wa-agent"')
    expect(html).toContain('href="/whatsapp-marketing-agent/pricing"')
    expect(html).toContain("See the plan")
    expect(html).not.toContain("/wacrm#gbp-agent")
    expect(html).not.toContain("/wacrm#wa-agent")
    expect(html).not.toMatch(ABBREVIATED_AGENT)
    expect(html).not.toMatch(DRAFT_STATUS)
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
    expect(html).not.toMatch(DRAFT_STATUS)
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
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(howItWorksMetadata.title).toEqual({ absolute: "How it works | WhatsApp Marketing Agent" })
    expect(typeof howItWorksMetadata.description).toBe("string")
  })

  it("renders the Pricing page with final prices, what you get and multi-branch card", () => {
    const html = renderToStaticMarkup(<PricingPage />)
    expectSingleHeading(html, "Three agents. Two plans. Priced by term.")
    expect(html).toContain("₹15,000")
    expect(html).toContain("₹25,000")
    expect(html).toContain("₹8,000")
    expect(html).toContain("exclusive of GST")
    expect(html).not.toContain("Draft pricing for review")
    expect(html).toContain("What you get")
    expect(html).toContain("Ask about multi-branch")
    expect(html).toContain('href="/wacrm"')
    expect(html).not.toMatch(DRAFT_STATUS)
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
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("Book a Free Demo")
    expectNoForbiddenAnchors(html)
    expect(faqMetadata.title).toEqual({ absolute: "FAQ | WhatsApp Marketing Agent" })
    expect(typeof faqMetadata.description).toBe("string")
  })

  it("uses the shared WACRM menu in the header on every page", () => {
    nav.pathname = "/whatsapp-marketing-agent/example"
    const html = renderToStaticMarkup(
      <WhatsAppMarketingAgentLayout>
        <div />
      </WhatsAppMarketingAgentLayout>,
    )
    const header = /<header[\s\S]*?<\/header>/.exec(html)?.[0] ?? ""
    for (const url of WACRM_MENU_URLS) {
      expect(header).toContain(`href="${url}"`)
    }
    expect(header).not.toContain("wa-mobile-menu")
    expect(header).not.toContain(">Where it fits</a>")
    expect(header).not.toContain(">Example</a>")
    expect(header).not.toContain('href="#')
    const active = [...header.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)].map(
      (match) => match[0],
    )
    expect(active).toHaveLength(1)
    expect(active[0]).toContain('href="/wacrm/whatsapp-marketing-agent"')
    expect(header).not.toContain(">Top<")
  })

  it("shows a Sign in button in the compact header next to the menu toggle", () => {
    const html = renderToStaticMarkup(
      <WhatsAppMarketingAgentLayout>
        <div />
      </WhatsAppMarketingAgentLayout>,
    )
    const header = /<header[\s\S]*?<\/header>/.exec(html)?.[0] ?? ""
    const compactHeader = /<div class="flex items-center xl:hidden">([\s\S]*?)<\/div>/.exec(header)?.[1] ?? ""
    expect(compactHeader).toContain('href="/login"')
    expect(compactHeader).toContain(">Sign in</a>")
    expect(compactHeader.indexOf('href="/login"')).toBeLessThan(
      compactHeader.indexOf('aria-controls="wacrm-mobile-menu"'),
    )
    expect(header.match(/href="\/login"/g)).toHaveLength(2)
  })

  it("gives the footer real page links and no hash section links", () => {
    const html = renderToStaticMarkup(<MarketingFooter />)
    for (const url of PAGE_URLS) {
      expect(html).toContain(`href="${url}"`)
    }
    expect(html).toContain('href="/wacrm"')
    expect(html).not.toContain('href="#')
    expect(html).not.toMatch(DRAFT_STATUS)
    expect(html).toContain("All rights reserved.")
  })

  it("leaves the main-site product links column out of the footer", () => {
    const html = renderToStaticMarkup(<MarketingFooter />)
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

  it("points the brand at the WhatsApp Marketing Agent overview instead of #top", () => {
    const html = renderToStaticMarkup(<MarketingBrand />)
    expect(html).toContain('href="/whatsapp-marketing-agent"')
    expect(html).not.toContain('href="#top"')
    expect(html).toContain('aria-label="Urban Growlyst — WhatsApp Marketing Agent home"')
  })
})
