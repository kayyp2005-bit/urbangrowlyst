# Merge the Urban Growlyst Website into wacrm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Urban Growlyst marketing website the public site of the wacrm app — one Next.js app, one domain (`https://urbangrowlyst.in`) — with Log in and Sign up links opening wacrm's existing `/login` and `/signup`.

**Architecture:** Copy the 10 active landing pages into wacrm's `src/app/(marketing)/` route group, landing-only code into `src/marketing/`, and landing `public/` assets into `public/`. Scope the landing palette, base typography, and custom utilities under `.marketing-site` in wacrm's single `src/app/globals.css`, and render the landing fonts/chrome through a server `MarketingShell` used by both `(marketing)/layout.tsx` and the root `not-found.tsx`. CRM routes, middleware, cache headers, and theming stay untouched.

**Tech Stack:** Next.js 16.4.6 (App Router), React 19.2.4, TypeScript 6, Tailwind CSS v4, framer-motion 14, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-28-merge-urbangrowlyst-site-design.md`

**Source website (read-only):** `C:\Users\kayyp\project\urbangrolyst-unpeccable-green-web-main` — read and copy from it; never modify it.

## Global Constraints

- Only new dependency: `framer-motion@^14.10.0` (the landing site's major). Do not add `react-icons` — brand icons are inline SVGs in `src/marketing/components/layout/brand-icons.tsx`.
- Never open or print `.env` or `.env.local` in either repo. Only `.env.example` may be read/edited, and only with placeholder values.
- Do not touch, stage, or revert the pre-existing uncommitted work (22 modified, 3 untracked): `CLAUDE.md`, `docs/public-api.md`, `mcp-server/src/client.ts`, `messages/{en,es,ko,pt}.json`, `src/app/api/automations/route.ts`, `src/app/api/whatsapp/config/route.test.ts`, `src/app/api/whatsapp/config/route.ts`, `src/components/settings/template-manager.tsx`, `src/lib/automations/engine.test.ts`, `src/lib/automations/engine.ts`, `src/lib/contacts/parse-contact-csv.test.ts`, `src/lib/contacts/parse-contact-csv.ts`, `src/lib/whatsapp/engine-send.ts`, `src/lib/whatsapp/send-health.test.ts`, `src/lib/whatsapp/send-health.ts`, `src/lib/whatsapp/template-components.test.ts`, `src/lib/whatsapp/template-components.ts`, `src/lib/whatsapp/template-validators.test.ts`, `src/lib/whatsapp/template-validators.ts`; untracked `src/app/api/automations/route.test.ts`, `src/lib/mcp-server-client.test.ts`, `src/lib/whatsapp/engine-send.test.ts`. Never run `git stash`, `git add -A`, `git add .`, or `git checkout -- .`. Commit only the explicit paths listed in each task.
- Keep `LICENSE` untouched; do not rewrite git history.
- Do not modify `next.config.ts`, `src/middleware.ts`, `src/app/layout.tsx`, CRM routes/APIs/auth, or the standalone website folder.
- Marketing pages keep existing copy, pricing, contact details, and design. Only change the domain `https://urbangrowlyst.com` → `https://urbangrowlyst.in` (leave `gmail.com` and social URLs alone).
- Spellings: marketing site `Urban Growlyst`; CRM app `UrbanGrowlyst`.
- All landing CSS variables/rules are scoped under `.marketing-site`; landing custom classes live in `@layer components`; copied marketing files contain no `dark:` utility classes.
- Demo form server action keeps reading `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (numeric), and optional `GOOGLE_SHEET_WEBHOOK_URL`.

## Review Focus

- **CRM dark theme on marketing pages:** a visitor whose browser has the CRM dark mode (`html[data-mode="dark"]`) opens `/` — marketing must keep the light print-shop palette and CRM pages must keep their dark theme. Pinned by the CSS/source assertions in `src/marketing/marketing-routes.test.ts` (Task 4) and the browser check (Task 6).
- **Unknown URL or CRM typo:** opening `/foo` must show the branded Urban Growlyst 404 inside the marketing shell with links to `/` and `/pricing`, not Next's default page. Pinned by the branded-404 render test in `src/marketing/components/layout/marketing-shell.test.tsx` (Task 4).
- **Demo form without env vars or with a bad phone:** submitting `/book-a-demo` with no Telegram/Sheets env configured or a malformed phone must show a graceful inline error and never throw. Pinned by `src/marketing/actions/submit-demo.test.ts` (Task 2).
- **`NEXT_PUBLIC_SITE_URL` unset or with trailing slashes:** canonical, robots, and sitemap URLs must resolve cleanly to `https://urbangrowlyst.in/...` (no `.com`, no `//`). Pinned by `src/marketing/config/site.test.ts` (Task 1) and the sitemap/robots assertions in `src/marketing/marketing-routes.test.ts` (Task 4).
- **Returning signed-in visitor / CRM routes after removing the `/` redirect:** clicking Log in or Sign up while signed in must still hit middleware → `/dashboard`, and deleting `src/app/page.tsx` must not disturb CRM routes. Pinned by re-running `src/middleware.test.ts` and the CRM route existence checks in `src/marketing/marketing-routes.test.ts` (Task 4).

## File map

**Create — shared marketing code (`src/marketing/`)**

- `config/site.ts`, `config/content.ts`, `config/pricing.ts` — landing config; `siteConfig.url` resolves `NEXT_PUBLIC_SITE_URL` with default `https://urbangrowlyst.in`.
- `lib/seo.ts`, `lib/utils.ts` — landing `createMetadata` (import rewritten) and `cn`.
- `actions/submit-demo.ts` — demo request server action (import rewritten).
- `components/` — active landing components only, preserving subfolders: `forms/demo-form.tsx`, `how-it-works/timeline.tsx`, `layout/{brand-icons.tsx (new),floating-actions.tsx,footer.tsx,logo.tsx,marketing-fonts.ts (new),marketing-shell.tsx (new),navbar.tsx}`, `loyalty/stamp-card-demo.tsx`, `review-tool/review-demo.tsx`, `shared/{benefit-grid,cta-banner,demo-button,legal-page,reveal,section-heading}.tsx`, `ui/{accordion,tabs}.tsx`, `use-cases/use-case-tabs.tsx`.
- Tests: `config/site.test.ts`, `actions/submit-demo.test.ts`, `components/layout/marketing-shell.test.tsx`, `marketing-routes.test.ts`, `auth-ctas.test.tsx`.

**Create — routes (`src/app/`)**

- `(marketing)/layout.tsx`, `(marketing)/template.tsx`, `(marketing)/page.tsx`, and the 9 page routes `(marketing)/{how-it-works,ai-review-tool,loyalty-program,pricing,use-cases,faq,book-a-demo,privacy,terms}/page.tsx`.
- `not-found.tsx` (branded 404 in `MarketingShell`), `robots.ts`, `sitemap.ts`.

**Modify**

- `src/app/globals.css` — add landing theme tokens; append scoped marketing CSS.
- `src/marketing/components/layout/navbar.tsx`, `footer.tsx`, `src/app/(marketing)/page.tsx` — Log in / Sign up entry points.
- `.env.example` — placeholder demo-form env vars.
- `package.json`, `package-lock.json` — `framer-motion` only.

**Delete**

- `src/app/page.tsx` (the `/` → `/dashboard` redirect).

**Copy**

- Landing `public/*` (top-level images/SVGs + `ig/`) → wacrm `public/`.

---

### Task 1: Marketing config, SEO helper, and utils

**Files:**
- Create: `src/marketing/config/site.ts`, `src/marketing/config/content.ts`, `src/marketing/config/pricing.ts`, `src/marketing/lib/seo.ts`, `src/marketing/lib/utils.ts`
- Test: `src/marketing/config/site.test.ts`

**Interfaces:**
- Produces: `siteConfig` (with `url: string`, `name: "Urban Growlyst"`, nav arrays, form option arrays), `whatsappUrl: string`; `createMetadata({ title, description, path }): Metadata`; `cn(...inputs: ClassValue[]): string`.

- [ ] **Step 1: Write the failing test** — `src/marketing/config/site.test.ts`

```ts
import { afterEach, describe, expect, it, vi } from "vitest";

const ENV_KEY = "NEXT_PUBLIC_SITE_URL";

async function loadSiteConfig() {
  vi.resetModules();
  const mod = await import("./site");
  return mod.siteConfig;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("marketing siteConfig", () => {
  it("defaults the public site URL to https://urbangrowlyst.in", async () => {
    vi.stubEnv(ENV_KEY, "");
    const { url } = await loadSiteConfig();
    expect(url).toBe("https://urbangrowlyst.in");
  });

  it("uses NEXT_PUBLIC_SITE_URL when set and strips trailing slashes", async () => {
    vi.stubEnv(ENV_KEY, "https://staging.urbangrowlyst.in///");
    const { url } = await loadSiteConfig();
    expect(url).toBe("https://staging.urbangrowlyst.in");
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/marketing/config/site.test.ts`
Expected: FAIL — cannot resolve `./site`.

- [ ] **Step 3: Create the files**

Copy from the source website (all under `C:\Users\kayyp\project\urbangrolyst-unpeccable-green-web-main`):
- `src/config/content.ts` → `src/marketing/config/content.ts` (verbatim)
- `src/config/pricing.ts` → `src/marketing/config/pricing.ts` (verbatim)
- `src/config/site.ts` → `src/marketing/config/site.ts`, with `url` resolved at module load:

```ts
// Your live website address (used for SEO, sitemap and social previews).
// Defaults to the merged app's domain; override with NEXT_PUBLIC_SITE_URL.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://urbangrowlyst.in").replace(/\/+$/, "");
```

and inside `siteConfig`: `url: siteUrl`. Keep every other value (phone, email `urbangrowlyst@gmail.com`, socials, nav, option arrays) unchanged.
- `lib/utils.ts` → `src/marketing/lib/utils.ts` (verbatim).
- `lib/seo.ts` → `src/marketing/lib/seo.ts`, changing only the import to `import { siteConfig } from "@/marketing/config/site"`. Leave the pre-existing `/og-image.png` paths unchanged (out of scope).

- [ ] **Step 4: Run the test and typecheck**

Run: `npx vitest run src/marketing/config/site.test.ts` → PASS (2 tests).
Run: `npm run typecheck` → exit 0.

- [ ] **Step 5: Commit**

```powershell
git add src/marketing/config/site.ts src/marketing/config/content.ts src/marketing/config/pricing.ts src/marketing/lib/seo.ts src/marketing/lib/utils.ts src/marketing/config/site.test.ts
git commit -m "Add Urban Growlyst marketing config and SEO helpers"
```

---

### Task 2: Marketing components, demo action, brand icons, env placeholders

**Files:**
- Create: `src/marketing/actions/submit-demo.ts`, `src/marketing/components/**` (active set listed in Step 5), `src/marketing/components/layout/brand-icons.tsx`, `src/marketing/actions/submit-demo.test.ts`
- Modify: `.env.example`, `package.json`, `package-lock.json`, copied `footer.tsx`, `floating-actions.tsx`, `ui/tabs.tsx`

**Interfaces:**
- Consumes: `siteConfig`, `branchOptions`, `businessTypes`, `preferredTimes` from `@/marketing/config/site`; `cn` from `@/marketing/lib/utils`.
- Produces: `submitDemoRequest(input: DemoRequest, variant: "full" | "compact"): Promise<DemoResult>`; `DemoForm`, `Timeline`, `FloatingActions`, `Footer`, `Logo`, `LogoMark`, `Navbar`, `StampCardDemo`, `ReviewDemo`, `ReplyDemo`, `BenefitGrid`, `CtaBanner`, `DemoButton`, `demoButtonClass`, `LegalPage`, `Reveal`, `Eyebrow`, `SectionHeading`, `PageHeader`, `Container`, `SectionRule`, `Accordion` family, `Tabs` family, `UseCaseTabs`; `InstagramIcon`, `FacebookIcon`, `WhatsAppIcon` (each `(props: React.SVGProps<SVGSVGElement>) => JSX.Element`).

- [ ] **Step 1: Write the failing test** — `src/marketing/actions/submit-demo.test.ts`

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { submitDemoRequest, type DemoRequest } from "./submit-demo";

const validFull: DemoRequest = {
  name: "Priya Sharma",
  businessName: "Brew & Bean Cafe",
  phone: "9876543210",
  businessType: "Café",
  branches: "1",
  preferredTime: "Morning",
};

beforeEach(() => {
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
  vi.stubEnv("TELEGRAM_CHAT_ID", "");
  vi.stubEnv("GOOGLE_SHEET_WEBHOOK_URL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("submitDemoRequest", () => {
  it("rejects a phone number that is not a valid 10-digit Indian mobile", async () => {
    const res = await submitDemoRequest({ ...validFull, phone: "12345" }, "full");
    expect(res).toEqual({ ok: false, message: "Please enter a valid 10-digit mobile number." });
  });

  it("returns the graceful error when no delivery destination is configured", async () => {
    const res = await submitDemoRequest(validFull, "full");
    expect(res).toEqual({
      ok: false,
      message: "Sorry, we couldn't send your request right now. Please call or WhatsApp us instead.",
    });
  });

  it("sends a full request to Telegram and reports success", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "-1001234567890");
    const calls: Array<{ url: unknown; init?: RequestInit }> = [];
    const fetchMock = vi.fn(async (url: unknown, init?: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await submitDemoRequest(validFull, "full");

    expect(res).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.telegram.org/bottest-token/sendMessage");
    const body = JSON.parse(String(calls[0].init?.body));
    expect(body.chat_id).toBe("-1001234567890");
    expect(body.text).toContain("Priya Sharma");
    expect(body.text).toContain("Brew &amp; Bean Cafe");
  });

  it("documents placeholder env vars for the demo form in .env.example", () => {
    const envExample = readFileSync(resolve(process.cwd(), ".env.example"), "utf8");
    expect(envExample).toContain("# TELEGRAM_BOT_TOKEN=");
    expect(envExample).toContain("# TELEGRAM_CHAT_ID=");
    expect(envExample).toContain("# GOOGLE_SHEET_WEBHOOK_URL=");
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/marketing/actions/submit-demo.test.ts`
Expected: FAIL — cannot resolve `./submit-demo`.

- [ ] **Step 3: Install `framer-motion` and add env placeholders**

Run: `npm install framer-motion@^14.10.0` (approved; changes only `package.json` and `package-lock.json`).

Append to `.env.example` (placeholders only, never real values):

```dotenv
# ------------------------------------------------------------------
# Marketing site demo form (optional; powers /book-a-demo)
# ------------------------------------------------------------------
# The demo form posts to Telegram and/or an optional Google Sheets
# webhook. Telegram needs both values; TELEGRAM_CHAT_ID must be numeric.
# Leave unset locally to exercise the form's graceful "couldn't send" message.
# TELEGRAM_BOT_TOKEN=replace-with-telegram-bot-token
# TELEGRAM_CHAT_ID=replace-with-numeric-chat-id
# GOOGLE_SHEET_WEBHOOK_URL=replace-with-google-sheets-webhook-url
```

- [ ] **Step 4: Copy the demo action and make the action test pass**

Copy `app/actions/submit-demo.ts` → `src/marketing/actions/submit-demo.ts`; change only the import to `import { branchOptions, businessTypes, preferredTimes } from "@/marketing/config/site"`.

Run: `npx vitest run src/marketing/actions/submit-demo.test.ts` → PASS (4 tests).

- [ ] **Step 5: Copy the active landing components**

Copy these files from `components/` in the source website into `src/marketing/components/` with the same subpaths (do **not** copy `components/home/*`, `components/pricing/*`, `components/shared/form-section.tsx`, `components/ui/button.tsx`, `components/ui/input.tsx`, `components/ui/label.tsx`):

`forms/demo-form.tsx`, `how-it-works/timeline.tsx`, `layout/floating-actions.tsx`, `layout/footer.tsx`, `layout/logo.tsx`, `layout/navbar.tsx`, `loyalty/stamp-card-demo.tsx`, `review-tool/review-demo.tsx`, `shared/benefit-grid.tsx`, `shared/cta-banner.tsx`, `shared/demo-button.tsx`, `shared/legal-page.tsx`, `shared/reveal.tsx`, `shared/section-heading.tsx`, `ui/accordion.tsx`, `ui/tabs.tsx`, `use-cases/use-case-tabs.tsx`.

Rewrite every import in the copied files:
- `@/components/` → `@/marketing/components/`
- `@/lib/` → `@/marketing/lib/`
- `@/src/config/` → `@/marketing/config/`
- `@/app/actions/submit-demo` → `@/marketing/actions/submit-demo`

Relative imports (`./reveal`, `./logo`, etc.) stay as-is.

- [ ] **Step 6: Create inline brand icons** — `src/marketing/components/layout/brand-icons.tsx`

Three components, each a 24×24 single-path SVG with `fill="currentColor"` spreading SVG props:

```tsx
import type { SVGProps } from "react";

function BrandIcon({ path, ...props }: SVGProps<SVGSVGElement> & { path: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d={path} />
    </svg>
  );
}

const INSTAGRAM_PATH = "M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z";
const FACEBOOK_PATH = "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z";
const WHATSAPP_PATH = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z";

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return <BrandIcon path={INSTAGRAM_PATH} {...props} />;
}

export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return <BrandIcon path={FACEBOOK_PATH} {...props} />;
}

export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return <BrandIcon path={WHATSAPP_PATH} {...props} />;
}
```

In the copied components:
- `layout/footer.tsx`: remove `import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa6"`; add `import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "./brand-icons"`; in `socials` use `Icon: InstagramIcon` and `Icon: FacebookIcon`; replace `<FaWhatsapp className="size-4 text-marigold" aria-hidden="true" />` with `<WhatsAppIcon className="size-4 text-marigold" aria-hidden="true" />`.
- `layout/floating-actions.tsx`: remove the `react-icons/fa6` import; add `import { WhatsAppIcon } from "./brand-icons"`; replace `<FaWhatsapp className="size-6" aria-hidden="true" />` with `<WhatsAppIcon className="size-6" aria-hidden="true" />`.

- [ ] **Step 7: Strip dormant `dark:` classes from `src/marketing/components/ui/tabs.tsx`**

Delete these classes from the three class strings in `TabsTrigger` (leave every other class untouched):
- line with `aria-disabled:opacity-50`: remove `dark:text-muted-foreground dark:hover:text-foreground`
- line `"group-data-[variant=line]/tabs-list:bg-transparent ..."`: remove `dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent`
- line `"data-active:bg-background ..."`: remove `dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground`

- [ ] **Step 8: Verify**

Run: `npm run typecheck` → exit 0 (fails if any `react-icons` import, legacy alias, or missing module remains).
Run: `npx vitest run src/marketing/actions/submit-demo.test.ts` → PASS (4 tests).

- [ ] **Step 9: Commit**

```powershell
git add package.json package-lock.json .env.example src/marketing/actions/submit-demo.ts src/marketing/actions/submit-demo.test.ts src/marketing/components/forms/demo-form.tsx src/marketing/components/how-it-works/timeline.tsx src/marketing/components/layout/brand-icons.tsx src/marketing/components/layout/floating-actions.tsx src/marketing/components/layout/footer.tsx src/marketing/components/layout/logo.tsx src/marketing/components/layout/navbar.tsx src/marketing/components/loyalty/stamp-card-demo.tsx src/marketing/components/review-tool/review-demo.tsx src/marketing/components/shared/benefit-grid.tsx src/marketing/components/shared/cta-banner.tsx src/marketing/components/shared/demo-button.tsx src/marketing/components/shared/legal-page.tsx src/marketing/components/shared/reveal.tsx src/marketing/components/shared/section-heading.tsx src/marketing/components/ui/accordion.tsx src/marketing/components/ui/tabs.tsx src/marketing/components/use-cases/use-case-tabs.tsx
git commit -m "Add Urban Growlyst marketing components and demo action"
```

---

### Task 3: Marketing shell, fonts, route-group layout, scoped CSS, assets

**Files:**
- Create: `src/marketing/components/layout/marketing-fonts.ts`, `src/marketing/components/layout/marketing-shell.tsx`, `src/marketing/components/layout/marketing-shell.test.tsx`, `src/app/(marketing)/layout.tsx`, `src/app/(marketing)/template.tsx`
- Modify: `src/app/globals.css`
- Copy: landing `public/*` → `public/`

**Interfaces:**
- Consumes: `Navbar`, `Footer`, `FloatingActions` from Task 2; `siteConfig` from Task 1.
- Produces: `marketingFontVariables: string`; `MarketingShell({ children }: { children: React.ReactNode })`; `(marketing)/layout.tsx` exports `metadata`, `viewport`, default `MarketingLayout`; `template.tsx` default `Template`.

- [ ] **Step 1: Write the failing test** — `src/marketing/components/layout/marketing-shell.test.tsx`

```tsx
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("./marketing-fonts", () => ({
  marketingFontVariables: "font-shoulders-test font-karla-test font-spline-test",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

import { MarketingShell } from "./marketing-shell";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("MarketingShell", () => {
  it("renders landing chrome, skip link, and font variables inside the marketing scope", () => {
    const html = renderToStaticMarkup(
      <MarketingShell>
        <p>Hello shop</p>
      </MarketingShell>,
    );
    expect(html).toContain('class="marketing-site grain');
    expect(html).toContain("font-shoulders-test");
    expect(html).toContain("font-karla-test");
    expect(html).toContain("font-spline-test");
    expect(html).toContain('href="#main"');
    expect(html).toContain("Skip to content");
    expect(html).toContain('<main id="main"');
    expect(html).toContain("Hello shop");
    expect(html).toContain("The shop");
    expect(html).toContain("Book a demo");
  });

  it("exports indexable metadata for the marketing route group", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.resetModules();
    const { metadata } = await import("@/app/(marketing)/layout");
    expect(metadata.metadataBase?.toString()).toBe("https://urbangrowlyst.in/");
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.title).toEqual({
      absolute: "Urban Growlyst | Turn Google searches into loyal customers",
      template: "%s | Urban Growlyst",
    });
    expect(metadata.icons).toMatchObject({ apple: "/apple-icon.png" });
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/marketing/components/layout/marketing-shell.test.tsx`
Expected: FAIL — cannot resolve `./marketing-shell`.

- [ ] **Step 3: Create fonts module, shell, layout, template**

`src/marketing/components/layout/marketing-fonts.ts`:

```ts
import { Big_Shoulders, Karla, Spline_Sans_Mono } from "next/font/google";

const shoulders = Big_Shoulders({
  subsets: ["latin"],
  variable: "--font-shoulders",
  weight: ["600", "700", "800", "900"],
  display: "swap",
});
const karla = Karla({ subsets: ["latin"], variable: "--font-karla", display: "swap" });
const spline = Spline_Sans_Mono({
  subsets: ["latin"],
  variable: "--font-spline",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const marketingFontVariables = `${shoulders.variable} ${karla.variable} ${spline.variable}`;
```

`src/marketing/components/layout/marketing-shell.tsx`:

```tsx
import { marketingFontVariables } from "./marketing-fonts";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { FloatingActions } from "./floating-actions";

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`marketing-site grain min-h-screen bg-paper text-ink ${marketingFontVariables}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border-2 focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="overflow-x-clip">
        {children}
      </main>
      <Footer />
      <FloatingActions />
    </div>
  );
}
```

`src/app/(marketing)/layout.tsx`:

```tsx
import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/marketing/config/site";
import { MarketingShell } from "@/marketing/components/layout/marketing-shell";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    absolute: `${siteConfig.name} | Turn Google searches into loyal customers`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-icon.png",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#17402F",
  width: "device-width",
  initialScale: 1,
};

export default function MarketingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <MarketingShell>{children}</MarketingShell>;
}
```

`title.absolute` is required so the root layout's `%s — UrbanGrowlyst` template does not wrap the marketing default title; `template` applies to deeper marketing segments.

`src/app/(marketing)/template.tsx`: copy the source website's `app/template.tsx` verbatim (`"use client"`, `motion.div` opacity fade, default export `Template`).

- [ ] **Step 4: Add landing tokens and scoped CSS to `src/app/globals.css`**

1. Inside the existing `@theme inline { ... }` block (wacrm's), add exactly:

```css
  --font-display: var(--font-shoulders), "Arial Narrow", ui-sans-serif, sans-serif;
  --color-paper: var(--paper);
  --color-paper-light: var(--paper-light);
  --color-paper-deep: var(--paper-deep);
  --color-ink: var(--ink);
  --color-forest: var(--forest);
  --color-forest-deep: var(--forest-deep);
  --color-tomato: var(--tomato);
  --color-tomato-dark: var(--tomato-dark);
  --color-marigold: var(--marigold);
  --color-mint: var(--mint);
  --color-line: var(--line);
  --color-brand: var(--tomato);
  --color-brand-light: var(--marigold);
  --color-brand-dark: var(--tomato-dark);
  --color-indigo-deep: var(--ink);
  --color-lavender: var(--paper);
```

Do not change any existing wacrm theme token or CRM `:root` / `html[data-mode]` / `html[data-theme]` block.

2. After the existing `@layer base { ... }` block, append a marketing section that ports the landing `app/globals.css` as follows (landing source line references are to `C:\Users\kayyp\project\urbangrolyst-unpeccable-green-web-main\app\globals.css`):

- **Unlayered** `.marketing-site { ... }`: paste the landing `:root` declaration list verbatim (landing lines 71–115: `--paper` through `--chart-5`, including the shadcn mappings and `--radius: 3px`), then add:
  ```css
  --font-sans: var(--font-karla), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-spline), ui-monospace, SFMono-Regular, monospace;
  --font-display: var(--font-shoulders), "Arial Narrow", ui-sans-serif, sans-serif;
  font-family: var(--font-sans);
  font-feature-settings: "kern" 1;
  ```
- **Unlayered** font utility overrides (comment: must beat Tailwind's `.font-mono`, which wacrm inlines as `var(--font-geist-mono)`):
  ```css
  .marketing-site .font-sans { font-family: var(--font-sans); }
  .marketing-site .font-mono { font-family: var(--font-mono); }
  .marketing-site .font-display { font-family: var(--font-display); }
  ```
- **`@layer base`** (new block): `.marketing-site ::selection { background: var(--tomato); color: var(--paper-light); }` and
  ```css
  .marketing-site h1, .marketing-site h2, .marketing-site h3, .marketing-site h4 {
    font-family: var(--font-display);
    letter-spacing: -0.005em;
  }
  ```
- **`@layer components`** (new block): convert every landing `@utility <name> { body }` into `.marketing-site .<name> { body }` keeping the body and nested `&:hover` / `&:active` rules verbatim. Names: `display-tight`, `label`, `rule-ink`, `ledger-lines`, `dot-grid`, `ledger-dots`, `stamp`, `btn-primary`, `btn-ghost`, `paper-card`, `cut-line`, `marquee-track`, `stamp-press`. Convert `.grain::after` (landing lines 142–151) to `.marketing-site.grain::after` (same declarations).
- **Top level:** copy `@keyframes marquee-scroll` and `@keyframes stamp-press` verbatim (landing lines 266–273, 281–294).
- **Top level:** reduced motion, scoped:
  ```css
  @media (prefers-reduced-motion: reduce) {
    .marketing-site *,
    .marketing-site *::before,
    .marketing-site *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
    .marketing-site .marquee-track {
      animation: none;
      transform: none;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    html:has(.marketing-site) {
      scroll-behavior: smooth;
    }
  }
  ```

Do **not** copy landing's `@import`s, `@custom-variant dark`, `@theme inline`, global `:root`, `html`, `body`, or `*` base rules. Placing landing classes in `@layer components` (below `utilities`) keeps utility overrides in the markup (e.g. `leading-[0.78]`, `border-paper/40`) working.

- [ ] **Step 5: Copy landing public assets**

Copy every file/folder under the source website's `public/` into wacrm's `public/` (no filename collisions exist): `apple-icon.png`, `icon.svg`, `icon-dark-32x32.png`, `icon-light-32x32.png`, `logo-lockup.png`, `logo-lockup-light.png`, `logo-mark.svg`, `logo-mark-reversed.svg`, `logo-sheet.png`, `placeholder*.{jpg,svg,png}`, and `ig/*`.

- [ ] **Step 6: Run tests and typecheck**

Run: `npx vitest run src/marketing/components/layout/marketing-shell.test.tsx` → PASS (2 tests).
Run: `npm run typecheck` → exit 0.

- [ ] **Step 7: Commit**

```powershell
git add src/marketing/components/layout/marketing-fonts.ts src/marketing/components/layout/marketing-shell.tsx src/marketing/components/layout/marketing-shell.test.tsx "src/app/(marketing)/layout.tsx" "src/app/(marketing)/template.tsx" src/app/globals.css public/
git commit -m "Add marketing shell, scoped theme, and landing assets"
```

---

### Task 4: Marketing pages, root not-found, robots, sitemap

**Files:**
- Create: `src/app/(marketing)/page.tsx`, `src/app/(marketing)/{how-it-works,ai-review-tool,loyalty-program,pricing,use-cases,faq,book-a-demo,privacy,terms}/page.tsx`, `src/app/not-found.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/marketing/marketing-routes.test.ts`
- Modify: `src/marketing/components/layout/marketing-shell.test.tsx` (add branded-404 test)
- Delete: `src/app/page.tsx`

**Interfaces:**
- Consumes: `siteConfig` (Task 1), landing components/actions (Task 2), `MarketingShell` (Task 3).
- Produces: routes `/`, `/how-it-works`, `/ai-review-tool`, `/loyalty-program`, `/pricing`, `/use-cases`, `/faq`, `/book-a-demo`, `/privacy`, `/terms`; root `/not-found`, `/robots.txt`, `/sitemap.xml`.

- [ ] **Step 1: Write the failing tests**

(a) Append to `src/marketing/components/layout/marketing-shell.test.tsx`:

```tsx
describe("branded 404", () => {
  it("renders the Urban Growlyst 404 inside the marketing shell and is noindex", async () => {
    const { default: NotFound, metadata } = await import("@/app/not-found");
    expect(metadata.title).toEqual({ absolute: "Page not found | Urban Growlyst" });
    expect(metadata.robots).toEqual({ index: false });

    const html = renderToStaticMarkup(<NotFound />);
    expect(html).toContain("marketing-site grain");
    expect(html).toContain("This page took a different route.");
    expect(html).toContain("Back to the shopfront");
    expect(html).toContain('href="/pricing"');
  });
});
```

(b) Create `src/marketing/marketing-routes.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

const MARKETING_ROUTES = [
  "",
  "how-it-works",
  "ai-review-tool",
  "loyalty-program",
  "pricing",
  "use-cases",
  "faq",
  "book-a-demo",
  "privacy",
  "terms",
];

function walk(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx|css)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) acc.push(full);
  }
  return acc;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("merged marketing route wiring", () => {
  it("serves the 10 marketing pages from the (marketing) route group and removes the root dashboard redirect", () => {
    for (const route of MARKETING_ROUTES) {
      expect(existsSync(join(SRC, "app", "(marketing)", route, "page.tsx"))).toBe(true);
    }
    expect(existsSync(join(SRC, "app", "(marketing)", "layout.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "(marketing)", "template.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "robots.ts"))).toBe(true);
    expect(existsSync(join(SRC, "app", "sitemap.ts"))).toBe(true);
    expect(existsSync(join(SRC, "app", "not-found.tsx"))).toBe(true);
    expect(existsSync(join(SRC, "app", "page.tsx"))).toBe(false);
  });

  it("keeps the CRM auth and dashboard routes in place", () => {
    for (const file of [
      "(auth)/login/page.tsx",
      "(auth)/signup/page.tsx",
      "(auth)/forgot-password/page.tsx",
      "(auth)/reset-password/page.tsx",
      "(dashboard)/dashboard/page.tsx",
      "(dashboard)/inbox/page.tsx",
    ]) {
      expect(existsSync(join(SRC, "app", file))).toBe(true);
    }
  });

  it("copied marketing files contain no CRM dark utilities, react-icons imports, legacy aliases, or the old .com domain", () => {
    const files = [
      ...walk(join(SRC, "marketing")),
      ...walk(join(SRC, "app", "(marketing)")),
      join(SRC, "app", "not-found.tsx"),
    ];
    expect(files.length).toBeGreaterThan(25);

    for (const file of files) {
      const text = readFileSync(file, "utf8");
      const name = relative(ROOT, file);
      expect(text, `${name} imports react-icons`).not.toContain("react-icons");
      expect(text, `${name} has a dark: utility`).not.toMatch(/(?<![a-z-])dark:/);
      expect(text, `${name} uses a legacy import alias`).not.toMatch(
        /["']@\/(components|lib|src\/config|app\/actions)\//,
      );
      expect(text, `${name} still references urbangrowlyst.com`).not.toMatch(/urbangrowlyst\.com/i);
    }
  });

  it("scopes landing CSS under .marketing-site and leaves CRM theming blocks intact", () => {
    const css = readFileSync(join(SRC, "app", "globals.css"), "utf8");
    expect(css).toMatch(/html\[data-mode="dark"\]\s*\{/);
    expect(css).toMatch(/html\[data-theme="violet"\]\s*\{/);
    expect(css).toMatch(/\.marketing-site\s*\{[^}]*--paper:\s*#f3ebdb/);
    expect(css).toMatch(/\.marketing-site\.grain::after/);
    expect(css).not.toMatch(
      /@utility\s+(?:display-tight|label|rule-ink|ledger-lines|dot-grid|ledger-dots|stamp|btn-primary|btn-ghost|paper-card|cut-line|marquee-track|stamp-press)\b/,
    );
  });
});

describe("merged SEO routes", () => {
  it("sitemap lists the 10 marketing pages on https://urbangrowlyst.in", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.resetModules();
    const { default: sitemap } = await import("@/app/sitemap");
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toHaveLength(10);
    expect([...urls].sort()).toEqual(
      MARKETING_ROUTES.map((route) => `https://urbangrowlyst.in${route}`).sort(),
    );
  });

  it("robots points crawlers at the .in sitemap and host", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.resetModules();
    const { default: robots } = await import("@/app/robots");
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://urbangrowlyst.in/sitemap.xml",
      host: "https://urbangrowlyst.in",
    });
  });
});
```

- [ ] **Step 2: Run them and confirm they fail**

Run: `npx vitest run src/marketing/components/layout/marketing-shell.test.tsx src/marketing/marketing-routes.test.ts`
Expected: FAIL — `@/app/not-found` and `(marketing)/page.tsx` missing, `src/app/page.tsx` still present.

- [ ] **Step 3: Copy the pages and routes**

From the source website:
- `app/page.tsx` → `src/app/(marketing)/page.tsx`
- `app/{how-it-works,ai-review-tool,loyalty-program,pricing,use-cases,faq,book-a-demo,privacy,terms}/page.tsx` → same folders under `src/app/(marketing)/`

In every copied page rewrite imports: `@/components/` → `@/marketing/components/`, `@/lib/` → `@/marketing/lib/`, `@/src/config/` → `@/marketing/config/`. In `(marketing)/privacy/page.tsx` and `(marketing)/terms/page.tsx` change only `https://urbangrowlyst.com` → `https://urbangrowlyst.in` (keep all other wording, including `urbangrowlyst@gmail.com`).

- `app/robots.ts` → `src/app/robots.ts` (change `@/src/config/site` to `@/marketing/config/site`).
- `app/sitemap.ts` → `src/app/sitemap.ts` (same import change).
- `app/not-found.tsx` → `src/app/not-found.tsx` with:
  - `import { Container } from "@/marketing/components/shared/section-heading";`
  - `import { DemoButton } from "@/marketing/components/shared/demo-button";`
  - `import { MarketingShell } from "@/marketing/components/layout/marketing-shell";`
  - `import { siteConfig } from "@/marketing/config/site";`
  - metadata:
    ```tsx
    export const metadata: Metadata = {
      title: { absolute: `Page not found | ${siteConfig.name}` },
      description: "Sorry, we couldn't find that page.",
      robots: { index: false },
    };
    ```
  - wrap the returned `<section>…</section>` in `<MarketingShell>…</MarketingShell>` (everything else unchanged).
- Delete `src/app/page.tsx`.

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run src/marketing/components/layout/marketing-shell.test.tsx src/marketing/marketing-routes.test.ts` → PASS.
Run: `npm run typecheck` → exit 0.
Run: `npx vitest run src/middleware.test.ts` → PASS (unchanged returning-user/protected-route behavior).

- [ ] **Step 5: Commit**

```powershell
git add "src/app/(marketing)/page.tsx" "src/app/(marketing)/ai-review-tool/page.tsx" "src/app/(marketing)/book-a-demo/page.tsx" "src/app/(marketing)/faq/page.tsx" "src/app/(marketing)/how-it-works/page.tsx" "src/app/(marketing)/loyalty-program/page.tsx" "src/app/(marketing)/pricing/page.tsx" "src/app/(marketing)/privacy/page.tsx" "src/app/(marketing)/terms/page.tsx" "src/app/(marketing)/use-cases/page.tsx" src/app/not-found.tsx src/app/robots.ts src/app/sitemap.ts src/app/page.tsx src/marketing/marketing-routes.test.ts src/marketing/components/layout/marketing-shell.test.tsx
git commit -m "Serve Urban Growlyst pages, branded 404, robots, and sitemap from wacrm"
```

---

### Task 5: Log in / Sign up entry points

**Files:**
- Modify: `src/marketing/components/layout/navbar.tsx`, `src/marketing/components/layout/footer.tsx`, `src/app/(marketing)/page.tsx`
- Test: `src/marketing/auth-ctas.test.tsx`

**Interfaces:**
- Consumes: `Navbar`, `Footer` (Task 2), homepage hero `DemoButton` + `Link` markup (Task 4).
- Produces: `/login` and `/signup` links in navbar (desktop + mobile menu), footer, and hero; all are Next.js `Link`s.

- [ ] **Step 1: Write the failing test** — `src/marketing/auth-ctas.test.tsx`

```tsx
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
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/marketing/auth-ctas.test.tsx`
Expected: FAIL — no `/login` or `/signup` links rendered.

- [ ] **Step 3: Add the links**

`src/marketing/components/layout/navbar.tsx`:
- Desktop: change the existing `<div className="hidden items-center pl-7 lg:flex">` to `<div className="hidden items-center gap-3 pl-7 lg:flex xl:gap-4">` and add before the Book a demo `Link`:
  ```tsx
  <Link href="/login" className="btn-ghost whitespace-nowrap text-ink hover:text-tomato-dark">
    Log in
  </Link>
  <Link
    href="/signup"
    className="inline-flex items-center gap-2 whitespace-nowrap border-2 border-ink bg-forest px-4 py-2.5 font-sans text-sm font-bold text-paper shadow-[3px_3px_0_var(--ink)] transition-all hover:-translate-y-px hover:bg-forest-deep hover:shadow-[4px_4px_0_var(--ink)]"
  >
    Sign up
  </Link>
  ```
- Keep the desktop nav links fitting at `lg`: change the `<ul className="hidden items-stretch gap-7 lg:flex">` to `gap-4 xl:gap-7`.
- Mobile menu: keep the existing Book a free demo `btn-primary` link and insert after it, before the phone link:
  ```tsx
  <div className="mt-3 grid grid-cols-2 gap-3">
    <Link
      href="/login"
      className="flex h-11 items-center justify-center border-2 border-ink bg-paper-light font-sans text-sm font-bold text-ink transition-colors hover:bg-paper-deep"
    >
      Log in
    </Link>
    <Link
      href="/signup"
      className="flex h-11 items-center justify-center border-2 border-ink bg-forest font-sans text-sm font-bold text-paper transition-colors hover:bg-forest-deep"
    >
      Sign up
    </Link>
  </div>
  ```

`src/marketing/components/layout/footer.tsx`:
- In the bottom bar, group the auth links beside `Made in Mumbai`:
  ```tsx
  <div className="flex flex-col gap-3 border-t border-paper/20 py-5 text-xs text-paper/50 sm:flex-row sm:items-center sm:justify-between">
    <p>
      © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
    </p>
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <Link href="/login" className="font-mono uppercase tracking-[0.12em] text-paper/70 transition-colors hover:text-marigold">
        Log in
      </Link>
      <Link href="/signup" className="font-mono uppercase tracking-[0.12em] text-marigold transition-colors hover:text-paper">
        Sign up
      </Link>
      <p className="font-mono uppercase tracking-[0.12em]">Made in Mumbai</p>
    </div>
  </div>
  ```

`src/app/(marketing)/page.tsx` hero CTA row: insert a Sign up `Link` immediately after `<DemoButton … />`, before the `See how it works` link:

```tsx
<Link
  href="/signup"
  className="group inline-flex items-center justify-center gap-2.5 border-2 border-ink bg-marigold px-6 py-4 font-sans text-base font-bold leading-none text-ink shadow-[4px_4px_0_var(--paper-light)] transition-all duration-150 hover:-translate-y-px hover:bg-paper-light hover:shadow-[5px_5px_0_var(--paper-light)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--paper-light)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-marigold/40 sm:text-lg"
>
  Sign up
  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
</Link>
```

(`ArrowRight` is already imported in the homepage.)

- [ ] **Step 4: Run the test and typecheck**

Run: `npx vitest run src/marketing/auth-ctas.test.tsx` → PASS (3 tests).
Run: `npm run typecheck` → exit 0.

- [ ] **Step 5: Commit**

```powershell
git add src/marketing/components/layout/navbar.tsx src/marketing/components/layout/footer.tsx "src/app/(marketing)/page.tsx" src/marketing/auth-ctas.test.tsx
git commit -m "Link marketing site to CRM login and signup"
```

---

### Task 6: Full verification and browser QA

No new code expected; this task confirms the merged app and fixes anything found.

- [ ] **Step 1: Run the full static suite**

Run: `npm run typecheck` → exit 0.
Run: `npm run lint` → exit 0 (0 errors).
Run: `npm run test` → all test files pass (existing suite + new marketing tests).
Run: `npm run build` → succeeds; route output includes `/`, the 9 marketing pages, `/robots.txt`, `/sitemap.xml`, `/login`, `/signup`, and the CRM dashboard routes.

- [ ] **Step 2: Browser-check the marketing site** (wacrm dev server on `http://localhost:3000`, unauthenticated, desktop + ~390px mobile width)

- `/` shows the Urban Growlyst homepage (hero headline, print-shop palette, display font), light paper background, zero console errors.
- Navbar: `Log in` → `/login`, `Sign up` → `/signup`, `Book a demo` → `/book-a-demo#demo-form`; mobile menu shows Log in, Sign up, Book a free demo.
- Hero shows `Sign up` beside `Book a Free Demo`; footer bottom bar shows `Log in` and `Sign up`; clicking each opens the matching CRM page.
- All 9 marketing routes load with their content; `/privacy` and `/terms` show `https://urbangrowlyst.in`; no page mentions `urbangrowlyst.com`.
- `/book-a-demo`: with demo env vars unset, submitting a valid form shows the inline "Sorry, we couldn't send your request right now. Please call or WhatsApp us instead." error; with the user's real env vars set, submission succeeds as before.
- `/foo` returns 404 and shows the branded "This page took a different route." page inside the marketing Navbar/Footer.

- [ ] **Step 3: Browser-check CRM and theme isolation**

- `/login` and `/signup` render unchanged; signed-out `/dashboard` still redirects to `/login`.
- Signed-in CRM pages (`/dashboard`, `/inbox`, etc.) still render in the CRM dark theme with no visual regression.
- With the CRM's mode set to dark (`localStorage["urbangrowlyst.mode"] = "dark"` / `html[data-mode="dark"]`), open `/`: marketing pages remain light (paper/ink/forest print-shop palette), no dark-theme bleed; return to `/dashboard`: CRM stays dark.
- Response header check on `/` (e.g. `curl -I http://localhost:3000/`): `Cache-Control: private, no-store` (existing wacrm policy unchanged); `/robots.txt` and `/sitemap.xml` reference `urbangrowlyst.in`.

- [ ] **Step 4: Confirm the working tree only contains intended changes**

Run: `git status --short`
Expected: the 22 pre-existing modified files and 3 pre-existing untracked tests are still modified/untracked exactly as at the start (not staged, not altered); no leftover scratch files; `LICENSE`, `next.config.ts`, `src/middleware.ts`, `src/app/layout.tsx` untouched; `C:\Users\kayyp\project\urbangrolyst-unpeccable-green-web-main` untouched.

---

## Deployment checklist (user's environment, not code)

- Set production `NEXT_PUBLIC_SITE_URL=https://urbangrowlyst.in`.
- Point Supabase Auth Site URL and redirect allow-list at `https://urbangrowlyst.in`.
- Point the WhatsApp webhook callback URL at `https://urbangrowlyst.in/api/whatsapp/webhook`.
- Add real `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and optional `GOOGLE_SHEET_WEBHOOK_URL` to the production environment (copy them yourself; never commit them). Rotate the old site's Telegram credentials if they were ever committed in its `.env.example`.
