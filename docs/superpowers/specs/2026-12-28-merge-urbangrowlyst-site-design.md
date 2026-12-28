# Merge the Urban Growlyst Website into wacrm — Design

**Date:** 2026-12-28
**Status:** Approved

## Goal

Make the Urban Growlyst marketing website the public landing site of the wacrm app: one Next.js application, one domain (`https://urbangrowlyst.in`), one deployment. A visitor opening the app root sees the Urban Growlyst website; its signup button opens the CRM's existing `/signup` page.

The user picked **Approach 1 — bring the website into wacrm** over keeping two linked sites or restyling the old wacrm landing page.

## What exists today

- **wacrm (this repo):** Next.js 16 App Router CRM with Supabase auth, `/login`, `/signup`, `/dashboard`, APIs, `next-intl`, dark/light theme tokens, and `src/app/page.tsx` redirecting `/` to `/dashboard`.
- **Urban Growlyst website** (`C:\Users\kayyp\project\urbangrolyst-unpeccable-green-web-main`): separate Next.js 16 app with 10 marketing pages (`/`, `/how-it-works`, `/ai-review-tool`, `/loyalty-program`, `/pricing`, `/use-cases`, `/faq`, `/book-a-demo`, `/privacy`, `/terms`), a print-shop design system, a demo-request server action, and no login/signup links.
- The website uses `framer-motion` and `react-icons/fa6`; wacrm has neither. All other website dependencies exist in wacrm.
- The website's CSS defines global tokens (including `--background`, `--foreground`, `--primary`, `--border`, `--font-mono`) that overlap with wacrm's theme tokens, and its base styles target `body`, `h1–h4`, and `*`.

## Scope

### Routes in the merged app

Marketing routes (public, indexable):

- `/` → Urban Growlyst homepage (replaces the `/dashboard` redirect)
- `/how-it-works`, `/ai-review-tool`, `/loyalty-program`, `/pricing`, `/use-cases`, `/faq`, `/book-a-demo`, `/privacy`, `/terms`

CRM routes stay at their current paths and behavior: `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/join/[token]`, `/dashboard`, `/inbox`, `/contacts`, `/pipelines`, `/broadcasts`, `/automations`, `/flows`, `/agents`, `/notifications`, `/agency`, `/settings`, `/api/*`, `/auth/*`. No marketing route collides with a CRM route.

### Signup / login entry points

On the marketing site:

- Desktop navbar: **Log in** link (`/login`) and **Sign up** button (`/signup`), alongside the existing **Book a demo** CTA.
- Mobile menu: **Log in** and **Sign up** actions in addition to **Book a free demo**.
- Homepage hero: a **Sign up** button beside **Book a Free Demo**.
- Footer: **Log in** and **Sign up** links.

All use existing landing button styling and Next.js client-side links. `middleware.ts` already redirects signed-in users from `/login` and `/signup` to `/dashboard`, so the buttons work for both visitors and returning users without new auth logic.

### Content and branding

- Keep the existing Urban Growlyst pages, copy, pricing, contact details, demo form, and visual design unchanged.
- Keep existing spellings until told otherwise: the marketing site remains **Urban Growlyst**, the CRM app remains **UrbanGrowlyst**.
- The old website folder stays untouched as a backup; wacrm becomes the single source of truth.

## Architecture

Single Next.js app (wacrm) with the existing root layout; landing routes live in a route group so the CRM stays intact.

- **Routes:** copy landing `app/*` pages into `src/app/(marketing)/*`. `src/app/(marketing)/layout.tsx` renders the marketing wrapper (`Navbar`, `Footer`, `FloatingActions`) inside wacrm's existing root layout. `src/app/(marketing)/page.tsx` owns `/`; delete the old root redirect page. Move `template.tsx` under `(marketing)` and `robots.ts`/`sitemap.ts` to `src/app/`. Put the landing 404 at root `src/app/not-found.tsx` wrapped in the marketing shell (fonts, `.marketing-site` tokens, `Navbar`, `Footer`) so unknown URLs such as `/foo` show the branded Urban Growlyst 404 instead of Next's built-in page. CRM typos use the same branded page.
- **Code:** put landing-only code under `src/marketing/`: `components/`, `config/` (`site.ts`, `pricing.ts`, `content.ts`), `lib/`, and `actions/submit-demo.ts`. Rewrite imports from `@/components/*`, `@/lib/*`, `@/src/config/*` to `@/marketing/*`. This avoids collisions with wacrm's own `src/components/ui`, `src/lib`, and `src/config`.
- **Styles:** keep one global stylesheet (`src/app/globals.css`), because Tailwind v4 generates utilities from one entry. Move the landing palette and shadcn variable overrides onto a `.marketing-site` wrapper class so wacrm's `html[data-mode]` / `html[data-theme]` theming is untouched on CRM routes. Add landing-only Tailwind color tokens (`paper`, `ink`, `forest`, `tomato`, `marigold`, `mint`, `line`), the `font-display` token, and the landing utilities/keyframes, scoped where they could affect CRM pages (`grain`, base typography, selection, reduced-motion rules). wacrm's dark variant keys off `html[data-mode="dark"]`, which would activate the few dormant `dark:` utility classes in the copied landing UI primitives (`ui/button.tsx`, `ui/input.tsx`, `ui/tabs.tsx`); remove those classes in the copied marketing files so the marketing site keeps its original light print-shop look regardless of the CRM theme.
- **Fonts:** load `Big_Shoulders`, `Karla`, and `Spline_Sans_Mono` with `next/font/google` in the marketing layout and apply their CSS variables to the `.marketing-site` wrapper; override `font-sans`/`font-mono`/heading fonts only inside that wrapper.
- **Assets:** copy the landing `public/*` assets into wacrm `public/`; metadata references `/icon.svg` and `/apple-icon.png`, and no filenames collide with wacrm's existing public files.
- **Metadata / SEO:** marketing layout exports the site title/description, `metadataBase`, icons, and `robots: { index: true, follow: true }` (overrides wacrm's root noindex only for marketing pages). Move `robots.ts` and `sitemap.ts` from the landing app to `src/app/`. Preserve landing per-page metadata exports. Marketing `siteConfig.url` uses `NEXT_PUBLIC_SITE_URL` when set, falling back to `https://urbangrowlyst.in`; because the merged app and marketing site share the `urbangrowlyst.in` domain, the CRM's existing public-URL variable is the single source for both. Correct the old `.com` address to `https://urbangrowlyst.in` in the copied `siteConfig` and in the Privacy Policy and Terms page copy (leave `gmail.com` and social URLs alone).
- **Caching and auth middleware:** leave `next.config.ts` cache headers and `src/middleware.ts` unchanged. Marketing pages inherit wacrm's `Cache-Control: private, no-store` and its per-request Supabase session check; making marketing pages CDN-cacheable or skipping auth middleware for them is a separate follow-up. Keep wacrm's standalone Docker build; do not port the old site's Netlify config.
- **Dependencies:** install `framer-motion` in wacrm (same major the landing site uses). Replace the two `react-icons/fa6` brand-icon usages with small inline SVG icons so `react-icons` is not added.
- **Demo form:** the server action continues reading `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and optional `GOOGLE_SHEET_WEBHOOK_URL`. Add placeholder entries to wacrm `.env.example`; the user must copy the real values from the old site's `.env.local` into wacrm's environment/deployment (do not inspect or commit secret files).

### Deployment checklist (user's environment, not code)

When the merged app goes live on `https://urbangrowlyst.in`:

- Set `NEXT_PUBLIC_SITE_URL=https://urbangrowlyst.in` in the production environment.
- Point Supabase Auth's Site URL and redirect allow-list at `https://urbangrowlyst.in`.
- Point the WhatsApp webhook callback URL at `https://urbangrowlyst.in/api/whatsapp/webhook`.
- Add the real demo-form Telegram/Google Sheets values to the production environment (copied from the old site's `.env.local` by the user, never committed).

### Alternatives considered

- **Multiple root layouts (`(marketing)` + `(crm)`):** clean CSS separation, but requires moving every existing CRM route into a new route group, including pre-existing dirty files, and complicates shared 404/icon handling. Rejected.
- **Iframe / reverse proxy:** keeps two apps but does not merge them; rejected.
- **Separate sites linked by URL:** the earlier approach 2; rejected by the user in favor of a merged app.

## Constraints and non-goals

- No redesign of the Urban Growlyst pages and no new CRM features.
- No changes to CRM auth, Supabase schema, APIs, webhooks, or dark/light theme behavior.
- Preserve the 22 pre-existing modified files and 3 pre-existing untracked test files; do not stage or alter their work.
- Do not touch `LICENSE`, upstream provenance, or git history.
- Do not read or print `.env`/`.env.local` secrets.
- Only one new package install: `framer-motion`.
- Do not delete the standalone `project/urbangrolyst-unpeccable-green-web-main` folder without explicit approval.

## Verification

- `npm run typecheck`, `npm run lint` (0 errors), `npm run test` (existing suite plus regression tests for the merged root route), and `npm run build`.
- Unit/integration test that `/` no longer redirects and marketing routes are wired; existing middleware tests still pass.
- Browser checks against local dev server, unauthenticated:
  - `/` renders the Urban Growlyst homepage with marketing styling intact and zero console errors.
  - Navbar/hero/footer **Sign up** opens `/signup`; **Log in** opens `/login`; marketing nav pages load.
  - CRM `/login` and `/signup` still render; protected `/dashboard` still redirects to `/login`.
- Browser check of the demo form: without env vars it shows the graceful error; with env vars in the user's environment it submits as before.
- Browser check of an unknown URL (e.g. `/foo`) shows the branded Urban Growlyst 404.
- Visual check of CRM pages (signed in) confirms dark theme and layout are unchanged, and marketing pages stay in the original light palette even when the CRM's `data-mode` is dark.
