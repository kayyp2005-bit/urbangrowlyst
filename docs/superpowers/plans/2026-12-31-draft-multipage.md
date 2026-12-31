# Draft Product Pages Multi-Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the two single-page draft sites (`/wacrm-draft` and `/wa-marketing-agent-draft`) into multi-page sites where every navbar and footer item opens its own page under the existing draft path.

**Architecture:** Each draft keeps its existing layout, navbar, footer, art and CSS. Each long section is extracted into a focused component under that draft's `_components/` folder; each route gets its own `page.tsx` composing those sections with its own metadata and a shared CTA band. Navbars and footers switch from `#anchor` links to real page URLs.

**Tech Stack:** Next.js 16 App Router (static pages, route folders under existing draft layouts), React 19 server components, `next/link`, `next/navigation` (`usePathname`), Tailwind utility classes already used in the drafts, Vitest + `renderToStaticMarkup` for route/nav tests.

**Spec:** `docs/superpowers/specs/2026-12-31-draft-multipage-design.md`

## Global Constraints

- Do not commit, push, or stage anything; leave every edit uncommitted for review.
- Do not change copy, prices, design tokens, art components, CSS modules, or the existing layout files except where this plan says so.
- No new packages. No changes to live marketing pages, CRM, auth, sitemap, robots or middleware.
- Leave `docs/superpowers/specs/2026-12-31-draft-multipage-design.md` untouched after writing it (part of the uncommitted work).
- Prices stay read from `@/app/_drafts/wacrm-pricing` (`draftPricing`, `rupees`, `multiBranchUrl`); "Draft pricing for review" and "Draft preview for review, not live yet" labels stay on every relevant page.
- Verification commands run sequentially: `npm run typecheck`, `npx eslint .`, `npm run test`, `npm run build`. Stop the dev preview server before `npm run build` and restart it after.
- Use `C:\Users\kayyp\.opencode\skills\impeccable\scripts\impeccable.cmd detect` directly (never through `npx`).

## Review Focus

- **Direct URL visits to subpages**: opening `/wacrm-draft/pricing` or `/wa-marketing-agent-draft/example` directly must render the full layout (navbar, footer, CTA), not just the section; covered by rendering every page module and by the browser route sweep.
- **Navigation really changes page**: no navbar/footer link may keep a `#section` href; the active page link shows `aria-current="page"`; covered by navbar/footer tests and the browser click-through.
- **Brand logo on subpages**: clicking the logo on a subpage must return to that draft's overview, not `#top`; covered by brand tests.
- **Single `h1` per page**: subpage sections use `h1` for their section title, overview keeps the hero `h1`; covered by per-page heading assertions.
- **Cross-draft links after split**: WA "Where it fits" cards must point at `/wacrm-draft/gbp-agent` and `/wacrm-draft/wa-agent` (old `/wacrm-draft#gbp-agent` links are dead after the split), and WACRM agent handoff links must point at the new subpages; covered by link assertions in both suites.

---

### Task 1: WACRM draft multi-page split

**Files:**
- Create: `src/app/wacrm-draft/draft-routes.test.tsx`
- Create: `src/app/wacrm-draft/_components/draft-hero.tsx`, `why-both-section.tsx`, `overview-agents.tsx`, `gbp-agent-section.tsx`, `wa-agent-section.tsx`, `how-it-works-section.tsx`, `pricing-section.tsx`, `faq-section.tsx`, `draft-cta.tsx`
- Create: `src/app/wacrm-draft/gbp-agent/page.tsx`, `wa-agent/page.tsx`, `how-it-works/page.tsx`, `pricing/page.tsx`, `faq/page.tsx`
- Modify: `src/app/wacrm-draft/page.tsx`, `_components/draft-navbar.tsx`, `_components/draft-footer.tsx`, `_components/draft-brand.tsx`

**Interfaces:**
- Produces page modules with `default` export and `metadata` (subpages): `@/app/wacrm-draft/page`, `@/app/wacrm-draft/gbp-agent/page`, `@/app/wacrm-draft/wa-agent/page`, `@/app/wacrm-draft/how-it-works/page`, `@/app/wacrm-draft/pricing/page`, `@/app/wacrm-draft/faq/page`.
- Produces section components: `DraftHero`, `WhyBothSection`, `OverviewAgents`, `GbpAgentSection`, `WaAgentSection`, `HowItWorksSection`, `PricingSection`, `FaqSection`, `DraftCta` (all no props).
- Produces updated `DraftNavbar`, `DraftFooter`, `DraftBrand` (same export names/signatures as today).

**Routes and headings:**
- `/wacrm-draft` overview — hero `h1` "Found on Google. Booked on WhatsApp."; sections: hero, why both (`#why-both` in-page jump from hero allowed), `OverviewAgents` ("Meet the two agents" cards for GBP Agent → `/wacrm-draft/gbp-agent`, WA Agent → `/wacrm-draft/wa-agent`, plus WA Marketing Agent callout → `/wa-marketing-agent-draft`), `DraftCta`.
- `/wacrm-draft/gbp-agent` — `h1` "Be found by the people already looking." + `DraftCta`; bottom link "Next: the WA Agent answers them" → `/wacrm-draft/wa-agent`; metadata title `{ absolute: "GBP Agent | WACRM" }`.
- `/wacrm-draft/wa-agent` — `h1` "Replies fast. Qualifies. Books them in." + `DraftCta`; "See the handoff in four steps" → `/wacrm-draft/how-it-works`; metadata `{ absolute: "WA Agent | WACRM" }`.
- `/wacrm-draft/how-it-works` — `h1` "Two agents. One relay." + `DraftCta`; metadata `{ absolute: "How it works | WACRM" }`.
- `/wacrm-draft/pricing` — `h1` "Three agents. Two plans. Priced by term." + `DraftCta`; metadata `{ absolute: "Pricing | WACRM" }`.
- `/wacrm-draft/faq` — `h1` "Good questions. Plain answers." + `DraftCta`; metadata `{ absolute: "FAQ | WACRM" }`.

**Navbar/footer/brand:**
- `NAV`: `Overview → /wacrm-draft`, `GBP Agent → /wacrm-draft/gbp-agent`, `WA Agent → /wacrm-draft/wa-agent`, `How it works → /wacrm-draft/how-it-works`, `Pricing → /wacrm-draft/pricing`, `FAQ → /wacrm-draft/faq`. Desktop and mobile menus render `<Link>`s from `NAV` (no "Top" entry). Active link (pathname === href) gets `aria-current="page"` and `border-tomato text-ink`; inactive keeps the existing classes with `border-transparent`.
- `DraftFooter` `draftLinks`: `WACRM overview → /wacrm-draft`, `GBP Agent → /wacrm-draft/gbp-agent`, `WA Agent → /wacrm-draft/wa-agent`, `How it works → /wacrm-draft/how-it-works`, `Pricing → /wacrm-draft/pricing`, `FAQ → /wacrm-draft/faq`, `WA Marketing Agent → /wa-marketing-agent-draft`, `Book a free demo → /book-a-demo#demo-form`.
- `DraftBrand`: `<Link href="/wacrm-draft">` with `aria-label="Urban Growlyst — WACRM home"` (replaces `<a href="#top">`).

- [x] **Step 1: Write failing tests** in `src/app/wacrm-draft/draft-routes.test.tsx`:
  - `vi.hoisted` pathname + `vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }))`.
  - Route files exist for all six paths (`readFileSync`/`existsSync` checks).
  - Render each page with `renderToStaticMarkup`; assert exactly one `<h1`; assert expected heading text, CTA label "Book a Free Demo", and for subpages metadata title/description.
  - `/wacrm-draft` overview: contains `OverviewAgents` card links `/wacrm-draft/gbp-agent` and `/wacrm-draft/wa-agent`; does not contain the pricing card (`₹15,000`).
  - `/wacrm-draft/gbp-agent` links to `/wacrm-draft/wa-agent`; `/wacrm-draft/wa-agent` links to `/wacrm-draft/how-it-works`; `/wacrm-draft/pricing` contains `₹15,000`, `₹25,000`, `₹8,000`, `Draft pricing for review`, `Ask about multi-branch`.
  - Rendered page HTML contains no `href="#pricing"`, `href="#faq"`, `href="#gbp-agent"`, `href="#wa-agent"`, `href="#how-it-works"`, `href="#what-it-does"`, `href="#example"`.
  - `DraftNavbar` at pathname `/wacrm-draft/pricing`: six `href`s above, `aria-current="page"` on the pricing link only, no `href="#` links.
  - `DraftFooter`: no `href="#` links, links include all six page URLs.
  - `DraftBrand`: renders `href="/wacrm-draft"` and not `href="#top"`.
- [x] **Step 2: Run the new test file** (`npx vitest run src/app/wacrm-draft/draft-routes.test.tsx`) and confirm it fails (missing route files/components and anchors present).
- [x] **Step 3: Extract sections and build routes.**
  - Move the existing JSX/data verbatim from `src/app/wacrm-draft/page.tsx` into the section components listed above; change the primary section heading from `h2` to `h1` in `GbpAgentSection`, `WaAgentSection`, `HowItWorksSection`, `PricingSection`, `FaqSection` (same classes/ids). Keep `WhyBothSection` and `WhatItDoes`-equivalent headings as `h2` on the overview.
  - `DraftHero`: keep hero JSX; "Why two agents" stays `<a href="#why-both">`; update arrow-navigation links: "Meet the GBP Agent" → `<Link href="/wacrm-draft/gbp-agent">` with `ArrowUpRight`; "Next: the WA Agent answers them" → `<Link href="/wacrm-draft/wa-agent">` with `ArrowUpRight`; "See the handoff in four steps" → `<Link href="/wacrm-draft/how-it-works">` with `ArrowUpRight`.
  - Build `OverviewAgents` from existing copy as described in the spec (two cards + Agent 03 callout, Counter Ledger borders/shadows/stamp labels, `DraftReveal`, `Container`/`Eyebrow`).
  - Replace `src/app/wacrm-draft/page.tsx` with the overview composition and add the five subpage `page.tsx` files with metadata.
  - Update navbar, footer, brand as specified. Keep all existing link/CTA labels.
- [x] **Step 4: Run** `npx vitest run src/app/wacrm-draft/draft-routes.test.tsx` and confirm pass.
- [x] **Step 5: No commit** (leave uncommitted).

### Task 2: WA Marketing Agent draft multi-page split

**Files:**
- Create: `src/app/wa-marketing-agent-draft/marketing-routes.test.tsx`
- Create: `src/app/wa-marketing-agent-draft/_components/marketing-hero.tsx`, `what-it-does-section.tsx`, `where-it-fits-section.tsx`, `example-section.tsx`, `how-it-works-section.tsx`, `pricing-section.tsx`, `faq-section.tsx`, `marketing-cta.tsx`
- Create: `src/app/wa-marketing-agent-draft/where-it-fits/page.tsx`, `example/page.tsx`, `how-it-works/page.tsx`, `pricing/page.tsx`, `faq/page.tsx`
- Modify: `src/app/wa-marketing-agent-draft/page.tsx`, `_components/marketing-navbar.tsx`, `_components/marketing-footer.tsx`, `_components/marketing-brand.tsx`

**Interfaces:**
- Produces page modules with `default` export and `metadata` (subpages): `@/app/wa-marketing-agent-draft/page`, `@/app/wa-marketing-agent-draft/where-it-fits/page`, `.../example/page`, `.../how-it-works/page`, `.../pricing/page`, `.../faq/page`.
- Produces section components: `MarketingHero`, `WhatItDoesSection`, `WhereItFitsSection`, `ExampleSection`, `HowItWorksSection`, `PricingSection`, `FaqSection`, `MarketingCta` (all no props).
- Produces updated `MarketingNavbar`, `MarketingFooter`, `MarketingBrand`.

**Routes and headings:**
- `/wa-marketing-agent-draft` overview — hero `h1` "Campaigns out. Regulars back."; sections: hero, `WhatItDoesSection` ("What it does", `h2`), `MarketingCta`.
- `/wa-marketing-agent-draft/where-it-fits` — `h1` "One counter. Three jobs." + `MarketingCta`; metadata `{ absolute: "Where it fits | WA Marketing Agent" }`.
- `/wa-marketing-agent-draft/example` — `h1` "One occasion. One offer. Sent and answered." + `MarketingCta`; metadata `{ absolute: "Example campaign | WA Marketing Agent" }`.
- `/wa-marketing-agent-draft/how-it-works` — `h1` "Set up once. Then it runs." + `MarketingCta`; metadata `{ absolute: "How it works | WA Marketing Agent" }`.
- `/wa-marketing-agent-draft/pricing` — `h1` "Three agents. Two plans. Priced by term." + `MarketingCta`; metadata `{ absolute: "Pricing | WA Marketing Agent" }`.
- `/wa-marketing-agent-draft/faq` — `h1` "Good questions. Plain answers." + `MarketingCta`; metadata `{ absolute: "FAQ | WA Marketing Agent" }`.

**Navbar/footer/brand:**
- `NAV`: `Overview → /wa-marketing-agent-draft`, `Where it fits → /wa-marketing-agent-draft/where-it-fits`, `Example → /wa-marketing-agent-draft/example`, `How it works → /wa-marketing-agent-draft/how-it-works`, `Pricing → /wa-marketing-agent-draft/pricing`, `FAQ → /wa-marketing-agent-draft/faq`. Same `<Link>`, active `aria-current="page"`, styles as WACRM draft; no "Top" entry.
- `MarketingFooter` `draftLinks`: `Overview → /wa-marketing-agent-draft`, `Where it fits → /wa-marketing-agent-draft/where-it-fits`, `Example campaign → /wa-marketing-agent-draft/example`, `How it works → /wa-marketing-agent-draft/how-it-works`, `Pricing → /wa-marketing-agent-draft/pricing`, `FAQ → /wa-marketing-agent-draft/faq`, `WACRM overview → /wacrm-draft`, `Book a free demo → /book-a-demo#demo-form`.
- `MarketingBrand`: `<Link href="/wa-marketing-agent-draft">` with `aria-label="Urban Growlyst — WA Marketing Agent home"`.

**Cross-links:**
- Hero "See an example campaign" → `<Link href="/wa-marketing-agent-draft/example">` with `ArrowUpRight`.
- `WhereItFitsSection` role cards: GBP Agent → `/wacrm-draft/gbp-agent`; WA Agent → `/wacrm-draft/wa-agent`; WA Marketing Agent (`See the plan`) → `/wa-marketing-agent-draft/pricing` (use `ArrowUpRight` for all three).

- [x] **Step 1: Write failing tests** in `src/app/wa-marketing-agent-draft/marketing-routes.test.tsx` mirroring the WACRM suite:
  - Route files exist for all six paths.
  - Each page renders exactly one `<h1>`, expected heading text, "Book a Free Demo" CTA, and subpage metadata title/description.
  - Overview does not contain pricing amounts (`₹15,000`) nor FAQ heading; overview hero links to `/wa-marketing-agent-draft/example`.
  - `/where-it-fits` links to `/wacrm-draft/gbp-agent`, `/wacrm-draft/wa-agent`, `/wa-marketing-agent-draft/pricing` and not `/wacrm-draft#gbp-agent` or `/wacrm-draft#wa-agent`.
  - `/pricing` contains `₹15,000`, `₹25,000`, `₹8,000`, `Draft pricing for review`, `What you get`, `Ask about multi-branch`; `/faq` contains "Will it spam people?".
  - No rendered page contains `href="#pricing"`, `href="#faq"`, `href="#where-it-fits"`, `href="#example"`, `href="#how-it-works"`.
  - `MarketingNavbar` at pathname `/wa-marketing-agent-draft/example`: six page hrefs, `aria-current="page"` only on Example, no `href="#` links.
  - `MarketingFooter`: no `href="#` links, includes all six draft page URLs.
  - `MarketingBrand`: `href="/wa-marketing-agent-draft"`, no `href="#top"`.
- [x] **Step 2: Run the new test file** and confirm failure.
- [x] **Step 3: Extract sections and build routes** as specified; change section headings to `h1` on standalone subpages only (`WhatItDoesSection` stays `h2` on overview); update navbar, footer, brand, cross-links; add metadata.
- [x] **Step 4: Run** `npx vitest run src/app/wa-marketing-agent-draft/marketing-routes.test.tsx` and confirm pass.
- [x] **Step 5: No commit**.

### Task 3: Verification

**Files:**
- Modify: `docs/superpowers/plans/2026-12-31-draft-multipage.md` (tick checkboxes + verification record)

- [x] **Step 1:** Stop the dev server on port 3000, then run sequentially: `npm run typecheck`, `npx eslint .`, `npm run test`, `npm run build`. Confirm build lists `/wacrm-draft`, `/wacrm-draft/gbp-agent`, `/wacrm-draft/wa-agent`, `/wacrm-draft/how-it-works`, `/wacrm-draft/pricing`, `/wacrm-draft/faq`, `/wa-marketing-agent-draft`, `/wa-marketing-agent-draft/where-it-fits`, `/wa-marketing-agent-draft/example`, `/wa-marketing-agent-draft/how-it-works`, `/wa-marketing-agent-draft/pricing`, `/wa-marketing-agent-draft/faq` as static (`○`) routes.
- [x] **Step 2:** Restart `npm run dev` in the background; confirm the 12 URLs return 200 and each page's HTML has one `<h1>`, noindex meta, and links to real pages.
- [x] **Step 3:** Playwright sweep (fresh desktop + mobile contexts): visit every page, confirm URL stays on the visited route when clicking each navbar item (e.g. from `/wacrm-draft` click "Pricing" → URL `/wacrm-draft/pricing`, page shows "Three agents. Two plans. Priced by term."; logo returns to overview; mobile menu items navigate), no console errors, no horizontal overflow, screenshots of overview + one subpage per draft.
- [x] **Step 4:** Run `impeccable.cmd detect` on new/modified files; expect `[]` or only pre-existing advisory notes.
- [x] **Step 5:** `git status --short` to confirm only expected uncommitted files; record verification in this plan.

## Verification Record

Recorded 2026-12-31. Nothing committed, pushed, merged or deployed.

- **Route tests (TDD):** `src/app/wacrm-draft/draft-routes.test.tsx` and `src/app/wa-marketing-agent-draft/marketing-routes.test.tsx` each written first and seen fail (missing subpage modules), then pass 10/10 after the split.
- **Typecheck:** `npm run typecheck` — exit 0, no errors.
- **ESLint:** `npx eslint .` — 0 errors, 41 pre-existing warnings; `npx eslint src/app/wacrm-draft src/app/wa-marketing-agent-draft` — clean, no output.
- **Tests:** `npm run test` — 212 files passed, 2,291 tests passed (was 210 files / 2,271 tests before the two new suites).
- **Build:** `npm run build` — exit 0. All 12 draft routes built static (`○`): `/wacrm-draft`, `/wacrm-draft/gbp-agent`, `/wacrm-draft/wa-agent`, `/wacrm-draft/how-it-works`, `/wacrm-draft/pricing`, `/wacrm-draft/faq`, `/wa-marketing-agent-draft`, `/wa-marketing-agent-draft/where-it-fits`, `/wa-marketing-agent-draft/example`, `/wa-marketing-agent-draft/how-it-works`, `/wa-marketing-agent-draft/pricing`, `/wa-marketing-agent-draft/faq`. Only the known pre-existing warnings (Turbopack root, workerThreads fallback, middleware deprecation, Edge Runtime, Big Shoulders font override).
- **Raw HTML check (dev server restarted):** 12/12 URLs return 200; each has exactly one `<h1>`, `robots` noindex/nofollow, the "Draft preview for review, not live yet." label, and only real page links (no forbidden hash anchors). Problems: `[]`.
- **Playwright sweep (fresh signed-out desktop 1440×900 and mobile 390×844 contexts):** all 12 pages visited in both viewports — status 200, one `h1` matching the expected copy, correct page title per route, noindex/nofollow, draft label, demo CTA link, current nav item marked `aria-current="page"`, no horizontal overflow, no console errors. Clicking every desktop navbar item on both drafts lands on the matching URL; logo returns to each draft overview; WA `/where-it-fits` cards link to `/wacrm-draft/gbp-agent` and `/wacrm-draft/wa-agent`; WACRM `/wa-agent` handoff link goes to `/wacrm-draft/how-it-works`; mobile menus navigate and close, and mark the active page. Report: `{ "failures": [], "consoleErrors": [] }`. Screenshots saved in `C:\Users\kayyp\AppData\Local\Temp\opencode\draft-shots\` (overview + pricing desktop, overview + example mobile).
- **Impeccable:** `impeccable.cmd detect --json` on the 37 new/modified draft files — `[]`.
- **Git status:** new `src/app/wacrm-draft/`, `src/app/wa-marketing-agent-draft/`, `src/app/_drafts/`, spec and plan remain untracked/unstaged alongside pre-existing uncommitted work; no commit, push, merge or deploy performed.
- **Dev server:** running again at `http://localhost:3000`.

## Follow-up 2026-12-31: café example → tours & travel agency example (WA draft only)

Requested after the split (user chose option 1): replace the illustrative café campaign in the WA Marketing Agent draft with one tours & travel agency example.

- **Files changed:** `src/app/wa-marketing-agent-draft/_components/marketing-hero-art.tsx`, `_components/marketing-example-art.tsx`, `_components/example-section.tsx`, `example/page.tsx`, `marketing-routes.test.tsx`.
- **New illustrative example:** Holiday Trails Travels — long weekend, 3-night hill-station escape at ₹12,999 per person for 128 past travellers; approved 10:01 am; Arjun replies at 10:14 am ("2 adults, leaving Friday?"); example report 128 sent / 96 read / 7 replied. Every piece stays labelled Example with "Names, numbers and messages are illustrative."
- **TDD:** route test updated first and seen fail (2 tests), then implemented; `npx vitest run src/app/wa-marketing-agent-draft/marketing-routes.test.tsx` — 10/10 pass.
- **Typecheck:** `npm run typecheck` — exit 0.
- **ESLint:** `npx eslint .` — 0 errors, 41 pre-existing warnings.
- **Tests:** `npm run test` — 212 files, 2,291 tests pass.
- **Build:** `npm run build` — exit 0; all 12 draft routes still built static.
- **Raw HTML check (dev server restarted):** WA routes 200, one `<h1>` each, noindex/nofollow intact; overview and Example pages carry the tours & travel example and no café copy remains.
- **Playwright:** full 12-route desktop + mobile sweep `{ "failures": [], "consoleErrors": [] }`; focused tours & travel check on WA overview + Example (desktop 1440×900, mobile 390×844) `{ "failures": [], "consoleErrors": [] }`. Screenshots in `C:\Users\kayyp\AppData\Local\Temp\opencode\draft-shots\` (`wa-overview-desktop-tours-settled.png`, `wa-example-desktop-tours.png`, `wa-example-art-mobile-tours.png`, and others).
- **Impeccable:** `impeccable.cmd detect --json` on the 5 changed files — `[]`.
- **Out of scope / untouched:** WACRM draft café sample art and main-site café sample content; WA footer industries list ("cafés, salons, gyms, clinics, restaurants") kept.
- **Git:** nothing committed or staged; everything remains uncommitted/untracked.

## Follow-up 2026-12-31: larger body and small text on both draft sites

Requested after the café → tours & travel swap: make body and small text roughly 10% bigger on both draft sites (all draft pages) without touching the main website.

- **Implementation:** `src/app/globals.css` adds a `.marketing-site.draft-type` scope that lifts the body/small type steps (for example `--text-sm` 0.875rem → 0.9625rem, `--text-base` 1rem → 1.1rem; FAQ answer 17.25px, step body 15.4px, intro 17.6px, CTA 19.8px, labels 12.1px). Both draft layouts carry the `draft-type` class; hand-set `text-[…rem]` sizes in draft components were scaled to match. Headings and the main site's type scale are unchanged. `src/app/_drafts/draft-typography.test.ts` guards the scale.
- **Verification (final run after both follow-ups):** `verify-draft-typography.mjs` over 13 routes at 1440×900 and 390×844, plus headers at 1024/1100/1180/1280 — computed sizes as expected, main site control keeps `--text-sm` 0.875rem / `--text-base` 1rem, drafts use 0.9625rem / 1.1rem; no horizontal overflow, clipped art text or header collisions. `{ "failures": [], "consoleErrors": [] }`.
- **Checks:** included in the typecheck, ESLint, test, build and raw HTML runs recorded in the next section (all pass).

## Follow-up 2026-12-31: WhatsApp Marketing Agent page + full agent names

Requested after the type-scale pass: add a WhatsApp Marketing Agent page to the WACRM draft (what it does + menu/footer entry) and write "WhatsApp Agent" and "WhatsApp Marketing Agent" in full in every visible string across both drafts. URLs, prices, draft flags and noindex unchanged.

- **New WACRM route:** `/wacrm-draft/whatsapp-marketing-agent` (`whatsapp-marketing-agent/page.tsx`, `_components/whatsapp-marketing-agent-section.tsx`, `_components/draft-marketing-art.tsx`) — forest hero with badge "Agent 03 · WhatsApp Marketing Agent", h1 "Campaigns out. Regulars back.", intro, link "Example campaign, pricing and FAQs" to `/wa-marketing-agent-draft`, and the Holiday Trails Travels example art (Example labels, sr-only caption "…are illustrative."). Below it, "What it does" (h2 "It runs the campaign. You run the shop.") with the same six capability cards as the Marketing Agent draft and the opt-in / Meta-approved template note. Ends with the shared draft CTA ("Book a Free Demo").
- **Menu + footer (WACRM draft):** 7 items — Overview · GBP Agent · WhatsApp Agent · WhatsApp Marketing Agent · How it works · Pricing · FAQ. Promo strip links to the new page. Full desktop nav shows at `xl` only, with `tracking-[0.08em]` and `gap-3` so all 7 fit inside the 1180 container at 1280 (measured: brand ends 198, nav 245–951, actions 951–1198, no header overflow); below `xl` the Menu panel carries all 7 items plus "Book a free demo", "Sign in" and the phone number. Footer "This draft" lists the 7 routes + Book a free demo; footer paragraph describes three agents.
- **Overview and copy:** `overview-agents.tsx` is now "Meet the three agents." with three cards (GBP paper, WhatsApp forest, WhatsApp Marketing marigold → new page) and the old Agent 03 strip removed. `draft-hero.tsx` badge "Meet your three AI agents.", three-agent paragraph and "Meet the WhatsApp Marketing Agent →" link. `why-both-section.tsx`, `wa-agent-section.tsx` (Agent 03 box), `pricing-section.tsx` bottom link, `faq-section.tsx` intro, `faq/page.tsx` and `layout.tsx` metadata updated for three agents. Every WACRM link to the marketing agent points to `/wacrm-draft/whatsapp-marketing-agent`; only the new page links out to `/wa-marketing-agent-draft`. `how-it-works` keeps "Two agents. One relay." / "We set up both agents" (locked by test).
- **Full names:** "WA Agent" → "WhatsApp Agent" and "WA Marketing Agent" → "WhatsApp Marketing Agent" across both draft folders (~37 `.tsx` files) and comments in `_drafts/wacrm-pricing.ts`. WA draft brand aria-label, breadcrumb ("← WACRM overview · GBP Agent + WhatsApp Agent"), page metadata titles and footer stamp now use the full name. Slugs `/wacrm-draft/wa-agent` and `/wa-marketing-agent-draft/...` unchanged.
- **TDD:** `draft-routes.test.tsx` rewritten first (7 routes, new page assertions, 3-card overview, 7-item nav/footer) and `marketing-routes.test.tsx` updated first (red seen); `_drafts/draft-naming.test.ts` added to ban abbreviated names. During the browser review a wrapped "WA / Agent" was spotted in `where-it-fits-section.tsx`; the naming test was tightened to `\bWA\s+(?:Marketing\s+)?Agent\b` across whole files (red on that line), then the source copy was fixed ("pair it with the WhatsApp Agent.") to green.
- **Typecheck:** `npm run typecheck` — exit 0.
- **ESLint:** `npx eslint .` — 0 errors, 41 pre-existing warnings.
- **Tests:** `npm run test` — 214 files, 2,296 tests passed. Targeted trio (`draft-routes`, `marketing-routes`, `draft-naming`) — 22/22 pass.
- **Build:** `npm run build` (dev server stopped first) — exit 0. All 13 draft routes static (`○`), including the new `/wacrm-draft/whatsapp-marketing-agent`; only the known pre-existing warnings.
- **Raw HTML check (dev server restarted):** 13/13 draft URLs 200, exactly one `<h1>` each, noindex/nofollow, draft preview label, full agent names in visible text (no "WA Agent"/"WA Marketing Agent"), no forbidden hash anchors (only the `#main` skip link; `#why-both` only on the WACRM overview), every internal link resolves, and WACRM pages other than the new page never link to `/wa-marketing-agent-draft`. `{ "checked": 13, "problems": [] }`.
- **Playwright (`verify-drafts.mjs`):** desktop 1440×900 + mobile 390×844 over all 13 routes; title/h1/noindex/active nav/demo CTA/draft label/no overflow; click-through of all 7 WACRM nav items and 6 WA nav items; logos back to overview; mobile menus; 1280 shows 7 desktop nav items with no Menu button, 1180 shows Menu button with desktop nav hidden; overview "Meet the three agents" + three card links; new page 6 cards, Example labelling, link to WA draft; cross-links (where-it-fits → GBP Agent, WhatsApp Agent handoff → How it works, pricing → new page, new page → WA draft). `{ "failures": [], "consoleErrors": [] }`.
- **Playwright type-scale sweep (`verify-draft-typography.mjs`):** 13 routes at 1440×900 and 390×844 plus headers at 1024/1100/1180/1280 — no horizontal overflow, no clipped art text, no header collisions, expected computed sizes. `{ "failures": [], "consoleErrors": [] }`.
- **Impeccable:** `impeccable.cmd detect --json` on 50 draft files — only the two expected advisory `design-system-font-size` notes for the intentional 1.078rem FAQ answer size in the renamed `faq-section.tsx` files; nothing new.
- **Screenshots:** `C:\Users\kayyp\AppData\Local\Temp\opencode\draft-shots\` (`final-wacrm-*`, `final-wa-where-*`, plus `new-wacrm-*` / `new-wa-*`).
- **Git:** nothing committed, staged, pushed, merged or deployed; all changes remain uncommitted/untracked. Publish scope still pending user decision.

## Follow-up 2026-12-31: WACRM café example → gym example

Requested from a screenshot of the WACRM draft: turn the café sample ("Brew & Bean Café") into a gym example.

- **One consistent example:** "Iron & Oak Gym" (Bandra West, Mumbai), 4.9 · 412 reviews, same example lead Riya, across the WACRM overview hero, GBP Agent and WhatsApp Agent artwork.
  - `draft-hero-art.tsx`: search "best gym near me", "Local result · Example / Iron & Oak Gym / 4.9 · 412 reviews · Bandra"; IO avatar; chat asks to book a trial session tomorrow, agent offers 7 am, Riya confirms, agent replies "Booked, Riya: trial session tomorrow at 7 am. I'll let the team know."; footer "Lead saved · Trial session · Tomorrow 7 am".
  - `draft-gbp-art.tsx`: IO avatar, "Iron & Oak Gym", "Gym · Bandra West, Mumbai", 4.9 · 412 reviews, same hours/actions/example checklist, updated sr-only figcaption.
  - `draft-wa-art.tsx`: IO avatar / "Iron & Oak Gym"; Riya says it is her first time and asks for a trainer, agent confirms "Noted, Riya. Trial session tomorrow at 7 am, and a trainer will show you around. Booked!"; lead rows Lead Riya · Session Trial session · Slot Tomorrow, 7 am · Source Google → WhatsApp; updated sr-only figcaption.
- **Scope / untouched:** No headings, prices, nav, URLs, draft flags or main-website files changed. Footer's general industry list ("cafés, salons, gyms, clinics, restaurants") unchanged. The WACRM WhatsApp Marketing Agent page keeps the Holiday Trails Travels art (the example linking to the full WhatsApp Marketing Agent draft); the WA marketing draft stays tours & travel.
- **TDD:** Added "uses one consistent gym example across the overview, GBP Agent and WhatsApp Agent artwork" to `wacrm-draft/draft-routes.test.tsx` first (red: no "Iron &amp; Oak Gym"); updated the three art components; fixed the remaining café chat header after the first green run; targeted file 12/12 pass.
- **Checks:** `npm run typecheck` exit 0; `npx eslint .` 0 errors, 41 pre-existing warnings; `npm run test` 214 files, 2,297 tests passed; `npm run build` (dev server stopped first) exit 0, all 13 draft routes static, build ID `vqXseZNpidoqJQHrFtot2`.
- **Raw HTML check (dev server restarted):** 13/13 draft URLs 200, one `<h1>` each, noindex/nofollow, draft label, full agent names, no forbidden anchors, every internal link resolves; overview/GBP/WA contain "Iron & Oak Gym" and no "Brew & Bean"; new marketing page still has Holiday Trails Travels. `{ "checked": 13, "problems": [] }`.
- **Playwright (`verify-drafts.mjs`):** `{ "failures": [], "consoleErrors": [] }`.
- **Playwright type-scale/overflow sweep (`verify-draft-typography.mjs`):** 13 routes, desktop + mobile + laptop header widths — `{ "failures": [], "consoleErrors": [] }`.
- **Screenshots (desktop 1440×900, mobile 390×844):** `gym-overview-desktop-top.png`, `gym-overview-mobile-top.png`, `gym-overview-mobile-art.png`, `gym-gbp-desktop.png`, `gym-gbp-mobile.png`, `gym-wa-desktop.png`, `gym-wa-mobile.png` in `C:\Users\kayyp\AppData\Local\Temp\opencode\draft-shots\` — no horizontal overflow, text wraps cleanly and stays inside cards.
- **Git:** nothing committed, staged, pushed, merged or deployed; all changes remain uncommitted/untracked. Publish scope still pending user decision.

## Follow-up 2026-12-31: Draft footer cleanup (main-site column + "Made in Mumbai")

Requested after a footer screenshot: remove the "Urban Growlyst" column of main-site product links from the draft previews, then remove the "Made in Mumbai" line.

- **Removed from both draft footers** (`src/app/wacrm-draft/_components/draft-footer.tsx`, `src/app/wa-marketing-agent-draft/_components/marketing-footer.tsx`): the `siteLinks` array (Urban Growlyst home, How it works, AI review tool, Loyalty program, Pricing, Use cases) and the "Urban Growlyst" column that rendered it, plus the `Made in Mumbai` paragraph in the bottom bar.
- **Kept:** brand blurb + socials + link to the other draft, the "This draft" page links, "Talk to us" contact list, bottom-bar Sign in / Privacy Policy / Terms of Service and the "Draft preview for review, not live yet." copyright line. Footer grid is now 3 columns on desktop (`1.35fr 0.95fr 1.05fr`); the brand block spans both columns at `sm` so "This draft" and "Talk to us" sit side by side there, single column on mobile.
- **Untouched:** the main public marketing footer (`src/marketing/components/layout/footer.tsx`) still has its own "Made in Mumbai"; main-site pages and e2e links unchanged.
- **TDD:** added "leaves the main-site product links column out of the footer" to `wacrm-draft/draft-routes.test.tsx` and `wa-marketing-agent-draft/marketing-routes.test.tsx` (both red first), then added the `Made in Mumbai` assertion (red first) before removing the line. Both files: 24/24 pass.
- **Checks:** `npm run typecheck` exit 0; `npx eslint .` 0 errors, 41 pre-existing warnings; `npm run test` 214 files, 2,299 tests passed; `npm run build` (dev server stopped first) exit 0, all 13 draft routes static.
- **Git:** changes left uncommitted on `main` after the earlier local merge (commit `a644821`); nothing pushed or deployed.

## Follow-up 2026-12-31: Drafts made final (clean URLs, indexable, final copy)

User approved making both product sites final: clean URLs, draft wording removed, indexable pages in the sitemap, and prices final as-is.

- **Final URLs (13 routes):** WACRM at `/wacrm` plus `/wacrm/gbp-agent`, `/wacrm/wa-agent`, `/wacrm/whatsapp-marketing-agent`, `/wacrm/how-it-works`, `/wacrm/pricing`, `/wacrm/faq`; WhatsApp Marketing Agent at `/whatsapp-marketing-agent` plus `/where-it-fits`, `/example`, `/how-it-works`, `/pricing`, `/faq`. Prices unchanged and final: All Three ₹15,000 (3 months) / ₹25,000 (6 months); WhatsApp Agent + WhatsApp Marketing Agent ₹8,000 (3 months) / ₹15,000 (6 months); per shop, exclusive of GST, WhatsApp message charges extra.
- **Renames:** `src/app/wacrm-draft` → `src/app/wacrm`; `src/app/wa-marketing-agent-draft` → `src/app/whatsapp-marketing-agent`; `src/app/_drafts` → `src/app/_wacrm`. CSS modules now `wacrm.module.css` and `whatsapp-marketing-agent.module.css`. WACRM component files dropped the `draft-` prefix and `Draft*` names became `Wacrm*` (`brand`, `cta`, `footer`, `navbar`, `reveal`, `hero`, `hero-art`, `gbp-art`, `wa-art`, `marketing-art`). Tests renamed to `wacrm/wacrm-routes.test.tsx`, `whatsapp-marketing-agent/marketing-routes.test.tsx`, `_wacrm/naming.test.ts`, `_wacrm/typography.test.ts`. `draftPricing` → `wacrmPricing`; `.draft-type` → `.product-type` (same 10% larger body/small-text scale); mobile menu id `draft-mobile-menu` → `wacrm-mobile-menu`.
- **SEO:** both product layouts now set `metadataBase: new URL(siteConfig.url)` and `robots: { index: true, follow: true }` (explicitly overriding the root layout's `index: false`). Page metadata descriptions no longer say "Draft … for review" or "draft pricing". `src/app/sitemap.ts` now lists 23 URLs (10 marketing + 13 product). `robots.txt` was already open and pointing at the sitemap.
- **Final copy:** footer stamps → `WACRM · WhatsApp-first CRM` and `WhatsApp Marketing Agent · by WACRM`; footer heading `This draft` → `Explore`; copyright → `© {year} Urban Growlyst. All rights reserved.`; pricing notes → `Prices shown for the full term · per shop · exclusive of GST. WhatsApp message charges, if any, are extra.` Legitimate uses of "draft" as a verb/noun stay (drafts the offer, edit any draft, The draft, draft offer). The main public site was left untouched (its footer still has "Made in Mumbai" and its menus do not link to the new product pages yet).
- **Redirects:** `next.config.ts` adds `redirects()` with permanent (308) rules for `/wacrm-draft` → `/wacrm` and `/wa-marketing-agent-draft` → `/whatsapp-marketing-agent`, each plus a `:path*` rule for subpages.
- **TDD:** route tests updated first for the final URLs/wording, indexable metadata and no draft links; `_wacrm` naming and typography tests updated for the new folders/class; `marketing-routes.test.ts` now asserts 23 sitemap URLs, retired draft folders absent, and the four redirect rules present. Focused run: 41/41 pass.
- **Checks:** `npm run typecheck` exit 0 (after clearing stale `.next` types from the old routes); `npx eslint .` 0 errors, 41 pre-existing warnings; `npm run test` 214 files, 2,305 tests passed; `npm run build` (dev server stopped first) exit 0, all 13 product routes static (`○`) and no draft routes. Production `next start` spot check: old URLs return 308 to the new paths; new pages return 200 with `robots: index, follow` and unchanged titles.
- **Browser/HTML verification (dev server restarted):** `verify-draft-html.mjs` `{ "checked": 13, "problems": [] }` (now also checks 308 redirects, all 13 product URLs in `/sitemap.xml` with no draft URLs, index/follow robots, no draft-preview wording, copyright line); `verify-draft-footers.mjs` `{ "failures": [], "consoleErrors": [] }` (Explore/Talk to us headings, no draft wording, desktop/tablet/mobile); `verify-drafts.mjs` `{ "failures": [], "consoleErrors": [] }` (13 routes desktop + mobile, index/follow robots, nav/footer click-through, mobile menus); `verify-draft-typography.mjs` `{ "failures": [], "consoleErrors": [] }` (type scale unchanged, no overflow/clipping/header collisions at 1440, 1024, 1100, 1180, 1280 and 390).
- **Impeccable:** `impeccable.cmd detect --json src\app\wacrm src\app\whatsapp-marketing-agent` — only the two expected advisory `design-system-font-size` notes for the intentional 1.078rem FAQ answer size; targeted changed-file run returned `[]`.
- **Screenshots reviewed:** footers (desktop + mobile), WACRM and WA pricing desktop, WACRM and WA overviews desktop, WACRM overview mobile, WA example mobile — all clean.
- **Git:** renames, edits and this note are left uncommitted on `main`; nothing pushed, merged or deployed. Open items: "Made in Mumbai" on the main public footer, and linking the new product pages from the main site's menus.

## Follow-up 2026-12-31: How it works covers all three agents

User asked to add the third agent to the WACRM How it works page and explain how the WhatsApp Marketing Agent works.

- **`src/app/wacrm/_components/how-it-works-section.tsx`:** heading `Two agents. One relay.` → `Three agents. One relay.`; intro now mentions campaigns that bring regulars back and "the three agents work together". Step 01 retitled `We set up all three agents` and mentions setting up the WhatsApp Marketing Agent. Added step 05 `The WhatsApp Marketing Agent brings regulars back` (owner chip `WhatsApp Marketing Agent`, marigold) explaining the flow: finds a reason to message (a festival, long weekend, slow weekday, or regulars not seen for a while), drafts an offer in the shop's voice, picks customers from WACRM contacts, waits for approval, sends as a Meta-approved WhatsApp template, and replies land in the WACRM inbox where the WhatsApp Agent or the team takes over. The other four steps are unchanged.
- **`src/app/wacrm/how-it-works/page.tsx`:** meta description now covers all three agents and the marketing agent's role.
- **Tests:** `src/app/wacrm/wacrm-routes.test.tsx` How it works test updated first (heading, five `<li>` steps, new titles, marketing-agent flow phrases, metadata includes "WhatsApp Marketing Agent"); `verify-drafts.mjs` expected h1 updated to `Three agents. One relay.`.
- **Checks:** focused `npx vitest run src/app/wacrm/wacrm-routes.test.tsx src/app/_wacrm` 3 files / 19 tests pass; full `npm run test` 214 files / 2,305 tests pass; `npx tsc --noEmit` exit 0; ESLint on the three changed files exit 0; `verify-wacrm-how.mjs` desktop 1440 / tablet 820 / mobile 390 returned `{ "failures": [], "consoleErrors": [] }` with 5 steps, one h1, no overflow and index/follow robots. Screenshots reviewed: desktop top + step 05, tablet step 05, mobile top + step 05 — clean.
- **Left as-is:** the WACRM overview hero link and section eyebrow `Why two agents` (the GBP Agent + WhatsApp Agent relay section) stay as they are; the hero already links separately to "Meet the WhatsApp Marketing Agent" and pricing already reads "Three agents. Two plans."
- **Git:** left uncommitted on `main`; nothing pushed or deployed.

## Follow-up 2026-12-31: Sign in button in the compact header

User asked for a visible Sign in button on the WACRM mobile/tablet hero view, where the header only showed the logo and Menu.

- **`src/app/wacrm/_components/navbar.tsx`:** the compact header cluster (shown below `xl`, next to the Menu toggle) now has a forest-filled, ink-bordered **Sign in** button (44px tall, 76–88px wide) linking to `/login`, placed before the Menu button. Menu button padding is `px-3` on tiny screens and `min-[360px]:px-2`; below 360px the "Menu" word is `sr-only` so the divider shows only the hamburger icon, leaving a 35px gap after the logo at 320px. `whitespace-nowrap` keeps the label on one line. Desktop (≥1280px) is unchanged.
- **`src/app/whatsapp-marketing-agent/_components/marketing-navbar.tsx`:** same compact Sign in button and narrow-screen Menu treatment, shown below `lg` (1024px).
- **Tests:** added `shows a Sign in button in the compact header next to the menu toggle` to both `wacrm-routes.test.tsx` and `marketing-routes.test.tsx` (red first; asserts the link sits in the compact cluster before the menu toggle and there are two `/login` links in SSR: desktop + compact).
- **Checks:** focused tests 2 files / 30 tests pass; full `npm run test` 214 files, 2,307 tests pass; `npx tsc --noEmit` exit 0; ESLint on changed files exit 0; Impeccable detect on changed files `[]`.
- **Browser (`verify-header-signin.mjs`):** both sites at 320/360/390/640/768/1008/1024/1180/1279/1280/1440: exactly one visible header Sign in; 44px tall when compact; brand gap 35px at 320 and 69px at 390; 8–12px gap to Menu; no document or nav overflow; click-through to `/login` from compact header and mobile menu works; no console errors. `verify-drafts.mjs` passes all 13 routes again (`{ "failures": [], "consoleErrors": [] }`). Screenshots reviewed at 320, 390, 1008, 1280 (WACRM) and 390, 1008 (WA) plus open mobile menu.
- **Git:** left uncommitted on `main`; nothing pushed or deployed.
