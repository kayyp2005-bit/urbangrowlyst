# Draft product pages as multi-page sites — short design

**Date:** 2026-12-31
**Status:** Approved in conversation ("yes" to the page map).

## Intent and why

The two draft product sites — WACRM (`/wacrm-draft`) and the WA Marketing Agent (`/wa-marketing-agent-draft`) — are single long pages whose menu links jump to sections (`#pricing`, `#faq`, …). The main Urban Growlyst site is multi-page, and the site owner wants the draft product sites built the same way: every menu item opens its own page with its own address.

## Goals

- Give every menu item in both draft navbars its own page under the existing draft path.
- Keep the same header, footer, design, copy, draft pricing figures ("Draft pricing for review") and "Draft preview for review, not live yet" labels on every page.
- Keep all draft addresses under `/wacrm-draft` and `/wa-marketing-agent-draft`, noindex/nofollow, out of the sitemap, and away from the live marketing pages.
- Each page has one `h1` and its own browser-tab title and description.
- Every page ends with the existing "Book a Free Demo" CTA band.
- The navbar marks the current page, and the logo goes to that draft's overview page.

## Non-goals

- No redesign, no copy rewrite, no pricing change.
- No changes to the public marketing pages, CRM, sitemap, robots, middleware or auth.
- No new packages.

## Approaches considered

1. **One folder of section components per draft, one `page.tsx` per route (chosen).** Matches how the main marketing site is built; keeps each page file short and lets pages share the existing section markup verbatim.
2. **One catch-all route rendering sections by slug.** Less code, but every page becomes param-driven and harder to reason about; metadata and static build output are less obvious. Rejected.
3. **Keep one page and add hash routes.** Still a single page; rejected — it is the problem.

## Page map

WACRM (`/wacrm-draft`):

- `/wacrm-draft` — overview: hero, why both agents, short summaries of the two agents + WA Marketing Agent link, CTA
- `/wacrm-draft/gbp-agent` — GBP Agent section as its own page
- `/wacrm-draft/wa-agent` — WA Agent section as its own page
- `/wacrm-draft/how-it-works` — four-step handoff
- `/wacrm-draft/pricing` — draft pricing table, multi-branch card, pricing note
- `/wacrm-draft/faq` — FAQ + contact details

WA Marketing Agent (`/wa-marketing-agent-draft`):

- `/wa-marketing-agent-draft` — overview: hero, what it does, CTA
- `/wa-marketing-agent-draft/where-it-fits` — the three agents / roles cards
- `/wa-marketing-agent-draft/example` — example café campaign
- `/wa-marketing-agent-draft/how-it-works` — four-step setup and approval
- `/wa-marketing-agent-draft/pricing` — draft pricing table, "What you get", multi-branch card, pricing note
- `/wa-marketing-agent-draft/faq` — FAQ + contact details

## Design decisions

- **Navbars:** `NAV` lists real page URLs. First item is "Overview" pointing to the draft home. Desktop and mobile menus use `next/link`; the current page gets `aria-current="page"` and an ink underline. The mobile "Top" entry is removed.
- **Logo/brand and footer:** the brand links to the draft overview page (not `#top`). Footer "This draft" links become page URLs.
- **Section headings:** on standalone subpages the section title becomes the page `h1` with the same styling; the overview keeps its hero `h1` and section `h2`s.
- **Existing cross-links:** "Meet the GBP Agent" → `/wacrm-draft/gbp-agent`; "Next: the WA Agent answers them" → `/wacrm-draft/wa-agent`; "See the handoff in four steps" → `/wacrm-draft/how-it-works`; WA hero "See an example campaign" → `/wa-marketing-agent-draft/example`; "Where it fits" role links point to the WACRM agent pages and the WA pricing page. The overview hero's "Why two agents" stays an in-page jump to the section directly below it on the overview.
- **Overview summaries (new markup, existing copy):** the WACRM overview adds a compact "Meet the two agents" section with two cards (GBP Agent, WA Agent) linking to their pages, plus the existing WA Marketing Agent callout. No new claims.
- **CTA:** extracted into one component per draft and rendered at the bottom of every page.
- **Metadata:** each subpage exports `metadata` with a unique `title` (`"<Page> | WACRM"` / `"<Page> | WA Marketing Agent"`, absolute) and description; draft layouts keep `robots: { index: false, follow: false }`.
- **Tests:** per draft, a Vitest suite asserts every route page exists, each renders exactly one `h1`, the expected heading/price/FAQ content, real page links in navbar/footer (no `#section` anchors), the active nav item, brand link, CTA on every page, and per-page metadata.
