# WA Marketing Agent Draft Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a standalone, unlisted draft page for the third WACRM agent — the WA Marketing Agent — and update the existing WACRM draft so the WA Agent is chat + booking only, with campaigns living on the new page.

**Architecture:** A new non-indexed route `src/app/wa-marketing-agent-draft/` with its own layout, navbar, footer, reveal, hero art, example art and CSS module, following the Counter Ledger system and the existing `/wacrm-draft` patterns. Shared draft prices live in a private, non-routable `src/app/_drafts/wacrm-pricing.ts` so both draft pages agree. The existing `/wacrm-draft` keeps its route and design, but its WA Agent copy, art, pricing and FAQ drop campaign claims and link to the new page.

**Tech Stack:** Next.js 16.4.6 App Router (static page), React 19, TypeScript, Tailwind CSS v4 + CSS Modules, lucide-react, Base UI accordion, Playwright for render verification.

**Spec:** This plan is the approved design record. The user approved option B (standalone page), delegated pricing and the WACRM overlap decision ("do whats best and make the pricing as per what will be good"). Grexa AI's WhatsApp Marketing AI Agent is reference only — no Grexa copy, logos, claims, ratings or testimonials are used.

## Decisions locked by this plan

- **Route:** `/wa-marketing-agent-draft` (folder `src/app/wa-marketing-agent-draft/`), metadata `robots: { index: false, follow: false }`, own chrome, `/wacrm-draft` untouched as a route. Not added to sitemap, nav, or any `(marketing)` page.
- **Draft pricing (placeholders, flagged "Draft pricing for review"), finalised by client instructions ("pricing make it 15000 for 3 months 25k for 6 months thts it"; "and another pricing is of wa agent plus marketing agent 8k for 3months and 15k for 6 months"):**
  - **All Three** (GBP Agent + WA Agent + WA Marketing Agent), "Recommended": **₹15,000 for 3 months / ₹25,000 for 6 months**, per shop.
  - **WA Agent + WA Marketing Agent**: **₹8,000 for 3 months / ₹15,000 for 6 months**, per shop. No GBP Agent in this plan; card aside points to All Three for Google.
  - Both plans are shown on both draft pages, with 3-month and 6-month term rows only. No 1-year term, no GBP-only plan, no standalone WA Marketing Agent plan, and no monthly plan.
  - All prices exclusive of GST; WhatsApp message charges, if any, extra.
  - Superseded drafts: single All Three-only plan at ₹15,000 / ₹25,000; term-based All Three ₹16,000 / ₹31,000 / ₹61,000, GBP Agent alone ₹7,999 / ₹10,999, WA Marketing Agent standalone ₹1,999/month; earlier monthly ₹2,499 WA Agent / ₹3,999 Both Agents / ₹4,999 All Three.
- **WACRM overlap:** WA Agent becomes chat + booking only. "Runs your campaigns" is removed from WACRM hero/meta/why-both/WA Agent section/steps/plans/FAQs; `DraftWaArt` drops the campaign slip; `DraftHeroArt` tag says "WA Agent · answers & books". Both draft pages show the same two term-priced plans (All Three and WA Agent + WA Marketing Agent, 3/6 months). Links to the WA Marketing Agent appear in the desktop top strip, hero, WA Agent section, pricing section/FAQ, and footer.
- **New page sections:** Hero (`#top`) → What it does (`#what-it-does`) → Where it fits (`#where-it-fits`) → Example (`#example`) → How it works (`#how-it-works`) → Pricing (`#pricing`) → FAQ (`#faq`) → CTA → footer. Navbar anchors: What it does, Where it fits, Example, How it works, Pricing, FAQ (six short labels, same count as WACRM draft).
- **Honesty:** Occasion-spotting, AI campaign drafting and reminder/follow-up campaigns are presented as what the WA Marketing Agent does (same draft status as WA Agent booking); they are not claimed as shipped today. No invented metrics, testimonials, client logos, star ratings or client names. Names, numbers and messages inside artifacts are illustrative and visibly labelled "Example". No "Most popular" or unverifiable claims. "Recommended" badge sits on All Three; both plans are real quotes, not invented.
- **Constraints:** No new packages. Do not touch `.env`/`.env.local`, `LICENSE`, `next.config.ts`, `src/middleware.ts`, live marketing pages/nav/footer, or pre-existing uncommitted work. No `git stash`, `git add -A/.`, `git checkout -- .`, commit, push or merge. Leave all edits uncommitted/unstaged.

## File map

**Create**

- `src/app/_drafts/wacrm-pricing.ts` — private shared constants: `draftPricing` (`allThree: { threeMonths: 15000, sixMonths: 25000 }`, `waAgentAndMarketing: { threeMonths: 8000, sixMonths: 15000 }`), `rupees(n)`, `multiBranchUrl`.
- `src/app/wa-marketing-agent-draft/layout.tsx` — metadata (absolute title, noindex/nofollow), viewport themeColor `#17402F`, `.marketing-site grain`, skip link, `#top`, navbar, main, footer.
- `src/app/wa-marketing-agent-draft/wa-marketing-agent-draft.module.css` — hero slip/tag/reply/menu animations, reveal states, reduced-motion fallbacks.
- `src/app/wa-marketing-agent-draft/page.tsx` — the eight sections and copy.
- `src/app/wa-marketing-agent-draft/_components/marketing-brand.tsx` — copy of DraftBrand for the new route.
- `src/app/wa-marketing-agent-draft/_components/marketing-navbar.tsx` — top strip links back to `/wacrm-draft`; six anchors; Log in + Book a demo; mobile menu.
- `src/app/wa-marketing-agent-draft/_components/marketing-footer.tsx` — campaign headline, draft stamp, links (section anchors + `/wacrm-draft`), contact strip.
- `src/app/wa-marketing-agent-draft/_components/marketing-reveal.tsx` — progressive reveal (copy of DraftReveal pattern, local CSS module).
- `src/app/wa-marketing-agent-draft/_components/marketing-hero-art.tsx` — example campaign dispatch slip + reply-inbox slip, labelled Example.
- `src/app/wa-marketing-agent-draft/_components/marketing-example-art.tsx` — example end-to-end campaign card (brief, approval, WhatsApp send, reply and handoff), labelled Example.

**Modify**

- `src/app/wacrm-draft/page.tsx` — remove campaign claims from WA Agent; add campaign cross-link; pricing becomes two term-priced cards (All Three and WA Agent + WA Marketing Agent) using shared constants; update hero/why-both/steps/FAQs/metadata copy.
- `src/app/wacrm-draft/_components/draft-navbar.tsx` — desktop top strip becomes a link to `/wa-marketing-agent-draft` ("New: WA Marketing Agent →"); keep phone.
- `src/app/wacrm-draft/_components/draft-footer.tsx` — description drops WA campaign claims; add link to WA Marketing Agent and WACRM overview anchors; mention campaigns live on the WA Marketing Agent page.
- `src/app/wacrm-draft/_components/draft-hero-art.tsx` — tag "WA Agent · answers & books".
- `src/app/wacrm-draft/_components/draft-wa-art.tsx` — remove example bulk campaign slip and unused `Megaphone` import; chat card only; figcaption updated.
- `src/app/wacrm-draft/layout.tsx` — metadata description removes WA Agent campaigns.

**Untouched:** all `(marketing)` routes and components, `src/app/globals.css`, `src/marketing/*`, config, env files, `LICENSE`.

## Review focus (failure modes to verify)

1. **Price drift between pages:** Both pages import the same `draftPricing`; rendered prices must read All Three ₹15,000 (3 months) / ₹25,000 (6 months) and WA Agent + WA Marketing Agent ₹8,000 (3 months) / ₹15,000 (6 months) only, with no 1-year price, GBP-only price, standalone monthly price, or old plans.
2. **Overlap contradiction:** `/wacrm-draft` must nowhere claim the WA Agent runs campaigns (except clearly handing campaigns to the WA Marketing Agent).
3. **New page reachability both ways:** `/wacrm-draft` links resolve to `/wa-marketing-agent-draft`; new page links resolve to `/wacrm-draft` (and `#gbp-agent`, `#wa-agent`, `#pricing`).
4. **Honesty labels:** Every mock artifact carries a visible "Example" label; pricing carries "Draft pricing for review"; no testimonials, logos, ratings or invented performance claims.
5. **Layout at 320/390/768/1024/1440 + reduced motion:** no horizontal overflow, no clipped pricing stamps/buttons, all reveals visible after scroll, no new console errors (pre-existing Base UI accordion warning under reduced motion excepted).

---

### Task 1: Shared draft pricing module

**Files:**
- Create: `src/app/_drafts/wacrm-pricing.ts`

**Interfaces:**
- Produces: `draftPricing`, `rupees(value: number): string`, `multiBranchUrl: string`.

- [x] **Step 1:** Write the module with `draftPricing = { allThree: { threeMonths: 15000, sixMonths: 25000 }, waAgentAndMarketing: { threeMonths: 8000, sixMonths: 15000 } } as const`; `rupees` formats with `toLocaleString("en-IN")` prefixed `₹`; `multiBranchUrl` uses `siteConfig.whatsappNumber` and a multi-branch enquiry message.
- [x] **Step 2:** Verify with `npx tsc --noEmit` (run after Task 2 wiring or now standalone) that types resolve.

### Task 2: Update WACRM draft to chat + booking only, add All Three and cross-links

**Files:**
- Modify: `src/app/wacrm-draft/page.tsx`, `_components/draft-navbar.tsx`, `_components/draft-footer.tsx`, `_components/draft-hero-art.tsx`, `_components/draft-wa-art.tsx`, `layout.tsx`.

**Consumes:** `draftPricing`, `rupees`, `multiBranchUrl` from `@/app/_drafts/wacrm-pricing`.

- [x] **Step 1: Page copy** — hero paragraph drops "runs bulk campaigns"; `waPoints` becomes three points (Replies straight away; Qualifies, then books; Hands over when needed). WA Agent heading becomes "Replies fast. / Qualifies. / Books them in." with the campaign handoff callout linking to `/wa-marketing-agent-draft`. `why-both` rows, `steps`, and `faqs` drop WA campaign claims and explain the WA Marketing Agent is the campaigns agent; FAQ "How much does WACRM cost?" lists both plans (All Three and WA Agent + WA Marketing Agent, 3/6 months); campaign FAQ says the WA Marketing Agent is included in both plans.
- [x] **Step 2: Pricing** — two term-priced cards in `md:grid-cols-2`: All Three (featured, "Recommended" stamp, 3-month and 6-month rows, all three agents included) and WA Agent + WA Marketing Agent (3-month and 6-month rows, two agents included, aside pointing to All Three for Google), both using shared constants; heading "Three agents. / Two plans. / Priced by term."; multi-branch strip and WA Marketing Agent link kept; note keeps "Draft pricing for review" and "Prices shown for the full term".
- [x] **Step 3: Components** — top strip link to `/wa-marketing-agent-draft`; footer description/link updates; `DraftHeroArt` tag "WA Agent · answers & books"; `DraftWaArt` removes campaign slip; layout description updated.
- [x] **Step 4:** Automated checks after Task 3 (typecheck, eslint, tests, build) and Playwright verification.

### Task 3: Build the standalone WA Marketing Agent draft page

**Files:**
- Create all files in `src/app/wa-marketing-agent-draft/` listed in the file map.

**Consumes:** `draftPricing`, `rupees`, `multiBranchUrl`; `DemoButton`, `Container`, `Eyebrow`, `Accordion*`, `WhatsAppIcon`, `siteConfig`, `whatsappUrl`, always-available lucide icons.

- [x] **Step 1: Shell** — `layout.tsx` (noindex/nofollow, skip link, `#top`, `marketing-site grain`), CSS module (hero artifacts, menu, reveal, reduced-motion), brand/navbar/footer/reveal using local CSS module.
- [x] **Step 2: Hero + art** — forest hero, eyebrow "Agent 03 · WA Marketing Agent", H1 "Campaigns out. / Regulars back.", approved subcopy, CTAs Book a Free Demo + "See an example campaign" (`#example`), trust line. `MarketingHeroArt` = rotated campaign dispatch slip (Long weekend · lapsed regulars · 128 customers Example; approved; message preview; delivered/read) with overlapped reply slip ("Riya: Yes please! Table for 2, Sunday around 7?" → "Inbox · Handed to your team", Example) and stamp.
- [x] **Step 3: What it does** — six numbered ledger cards: Finds the occasion; Writes the campaign; Picks the right customers; Sends offers and brochures; Sends reminders and follow-ups; Tracks it and hands over. Opt-in/Meta-approved templates footnote.
- [x] **Step 4: Where it fits** — forest strip "One counter. Three jobs." with GBP Agent → WA Agent → WA Marketing Agent (highlighted), links to `/wacrm-draft#gbp-agent`, `/wacrm-draft#wa-agent`, `/wacrm-draft`.
- [x] **Step 5: Example** — `MarketingExampleArt` + explanatory copy: campaign file (Long weekend; Lapsed regulars 128; Filter coffee + croissant ₹199; Approved), WhatsApp preview bubble with message and ticks, customer reply, handoff to WACRM inbox. Visible Example labels. Copy states names, numbers and messages are illustrative.
- [x] **Step 6: How it works** — four-step ledger: We set it up (Done for you) → It finds the moment (WA Marketing Agent) → You approve the send (You) → Replies come back to you (Your WACRM inbox).
- [x] **Step 7: Pricing** — two plan cards in `md:grid-cols-2`: featured forest All Three (3-month and 6-month rows from `rupees(draftPricing.allThree.*)`, all three agents included, Book a free demo) and WA Agent + WA Marketing Agent (3-month and 6-month rows from `rupees(draftPricing.waAgentAndMarketing.*)`, two agents included, Book a free demo, aside pointing to All Three for Google). Below, a two-column row holds the "WA Marketing Agent · included" features card and the multi-branch WhatsApp card; link to `/wacrm-draft`; draft note covers full-term prices per shop, "Draft pricing for review", GST and message charges extra. FAQs list both plans and say there is no standalone WA Marketing Agent plan.
- [x] **Step 8: FAQ + CTA** — eight FAQs with accordion (first open); tomato CTA banner "Your regulars are one message away." with DemoButton light, phone + WhatsApp links.

### Task 4: Verification and visual QA

- [x] `npx impeccable.cmd detect --json src/app/wa-marketing-agent-draft` → `[]`.
- [x] Run sequentially: `npm run typecheck`; `npx eslint . --quiet` (and `npx eslint .` to confirm only pre-existing warnings); `npm run test`; `npm run build` (confirm `/wa-marketing-agent-draft` and `/wacrm-draft` both static `○`).
- [x] Playwright script `verify-wa-marketing.mjs`: desktop 1440 + mobile 390 — no console errors/page errors, all reveals shown after scroll, 8 FAQ items, anchors present, cross-page links resolve, Example labels and draft pricing note present, screenshots captured and reviewed.
- [x] Playwright script update for WACRM draft: no page errors, two pricing cards - All Three (₹15,000 / 3 months, ₹25,000 / 6 months) with the only "Recommended" stamp, plus WA Agent + WA Marketing Agent (₹8,000 / 3 months, ₹15,000 / 6 months) - no 1-year/GBP-only/standalone/monthly or old prices, no "Runs campaigns"/"Runs your campaigns" in rendered text, WA Marketing links present, FAQ count 9, screenshots reviewed.
- [x] Narrow checks at 320/768/1024 for both pages: no horizontal overflow, no clipping, all reveals shown; reduced-motion context check (only pre-existing Base UI accordion warning).
- [x] Open the new page in the in-app browser at `http://localhost:3000/wa-marketing-agent-draft` and report results + remaining confirmations to the user; no commit/push.
- [x] **Pricing revision re-checks (superseded term-based prices):** `impeccable detect` `[]` on both drafts; typecheck, eslint, tests (207 files / 2,251 tests) and build passed; Playwright verified the earlier ₹16,000 / ₹31,000 / ₹61,000, ₹7,999 / ₹10,999 and standalone ₹1,999 prices, with FAQ panels, narrow widths, reduced motion and no overflow.
- [x] **Pricing simplification re-checks (₹15,000 / 3 months, ₹25,000 / 6 months only; one plan; superseded by the second plan below):** `impeccable detect` `[]`; typecheck, eslint, tests (207 files / 2,251 tests) and build passed; Playwright `verify-v4.json` and expanded FAQ check passed, screenshots `v4-*` reviewed.
- [x] **Second plan added (WA Agent + WA Marketing Agent at ₹8,000 / 3 months, ₹15,000 / 6 months):** `impeccable detect` `[]` on both drafts; `npm run typecheck` clean; `npx eslint . --quiet` clean; `npm run test` 207 files / 2,251 tests passed; `npm run build` passed with `/wa-marketing-agent-draft` and `/wacrm-draft` static `○`; Playwright `verify-v5.json` for both pages plus `check-v3-narrow.mjs` and expanded FAQ check (`faq-v5.txt`) passed on desktop 1440, mobile 390, tablet 768, narrow 320/1024 and reduced motion. Both pages show two cards: All Three (3 months ₹15,000 / 6 months ₹25,000, 3 agents, one "Recommended" stamp) and WA Agent + WA Marketing Agent (3 months ₹8,000 / 6 months ₹15,000, 2 agents, no stamp, aside pointing to All Three for Google); heading "Three agents. / Two plans. / Priced by term."; no 1-year/GBP-only/standalone/monthly or old prices anywhere; 9 WACRM FAQs and 8 WA FAQs with ₹8,000, ₹15,000 and ₹25,000 and no old prices; all 17 (WACRM) / 28 (WA) reveals shown, no overflow or clipped pricing content, cross-links work, only pre-existing console warnings (smooth scroll on route change, Base UI accordion under reduced motion). Screenshots `v5-*` and `v3-narrow-*-pricing-view.png` reviewed and clean. Dev server restarted for preview.
