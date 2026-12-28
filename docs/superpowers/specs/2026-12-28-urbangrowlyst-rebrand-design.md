# UrbanGrowlyst Rebrand — Design

**Date:** 2026-12-28
**Status:** Approved

## Goal

Make **UrbanGrowlyst** the single product name across the repository and the app: every user-visible surface, document, package metadata, and technical identifier a client or integrator can see.

## Approved decisions

- Brand name: **UrbanGrowlyst**; author/maintainer metadata: `UrbanGrowlyst`.
- Repository links point to `https://github.com/kayyp2005-bit/urbangrowlyst`.
- **Full rename**, including technical identifiers:
  - API key prefix: legacy prefix → `ug_live_`
  - Webhook headers: `X-UrbanGrowlyst-Event`, `X-UrbanGrowlyst-Webhook-Id`, `X-UrbanGrowlyst-Signature`
  - MCP package: `urbangrowlyst-mcp`; env vars: `URBANGROWLYST_BASE_URL`, `URBANGROWLYST_API_KEY`, `URBANGROWLYST_ENABLE_WRITES`, `URBANGROWLYST_ENABLE_BROADCASTS`; classes `UrbanGrowlystClient` / `UrbanGrowlystApiError`
  - Browser storage keys: `urbangrowlyst.*` / `urbangrowlyst:*`
  - Docker Compose project name and local Supabase project id: `urbangrowlyst`
- Rewrite `README.md` as the UrbanGrowlyst product README: no third-party site links, badges, or referral links.
- Update docs, changelog, `.github` templates, package metadata, env examples, comments, migration comments, and tests.
- Invite-link last-resort fallback: derive from the request origin instead of a hard-coded external domain.

## Constraints / non-goals

- Keep `LICENSE` untouched (MIT, Copyright (c) 2026 Arnas Donauskas). MIT requires the notice to travel with the code.
- Do not rewrite git history or erase commit provenance.
- Do not disturb pre-existing uncommitted work beyond references required to keep it compiling; keep it uncommitted.
- Existing live demo account emails in Supabase Auth are account data, not code; not migrated.
- No schema or functional behavior changes beyond identifier/string/comment renames and the invite fallback.

## Verification

- No legacy brand references remain in tracked files other than `LICENSE` (and historical git metadata).
- `npm run test`, `npm run typecheck`, `npm run lint` pass.
- App loads in the browser with UrbanGrowlyst branding and no console errors.
