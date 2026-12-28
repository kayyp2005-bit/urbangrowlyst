# UrbanGrowlyst Rebrand Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax. Preserve pre-existing uncommitted work in `docs/public-api.md`, `mcp-server/src/client.ts`, `src/app/api/whatsapp/config/route.ts`, the other 19 modified files, and the 3 untracked tests. Never sweep that work into a commit.

**Goal:** Make UrbanGrowlyst the only product name across app, docs, package metadata, and technical identifiers, without altering `LICENSE` or git history.

**Architecture:** Mostly mechanical brand replacement, plus one behavior-preserving extraction of invite URL base resolution so its new fallback can be unit-tested. Existing API/webhook/MCP/storage interfaces keep their shapes; only brand-bearing names change.

**Tech Stack:** Next.js 16, React 19, TypeScript, Vitest, Supabase, MCP SDK.

**Spec:** `docs/superpowers/specs/2026-12-28-urbangrowlyst-rebrand-design.md`

## Brand mapping

- Prose/product name: `UrbanGrowlyst`.
- Repo owner/slug: `kayyp2005-bit/urbangrowlyst`.
- Package author/maintainer metadata: `UrbanGrowlyst`; GitHub handles: `kayyp2005-bit`.
- API key prefix: `ug_live_` (constant `API_KEY_PREFIX`).
- Webhook headers: `X-UrbanGrowlyst-Event`, `X-UrbanGrowlyst-Webhook-Id`, `X-UrbanGrowlyst-Signature`.
- MCP package: `urbangrowlyst-mcp`; classes `UrbanGrowlystClient`, `UrbanGrowlystApiError`; env vars `URBANGROWLYST_BASE_URL`, `URBANGROWLYST_API_KEY`, `URBANGROWLYST_ENABLE_WRITES`, `URBANGROWLYST_ENABLE_BROADCASTS`.
- Browser storage keys/events/notification tags: `urbangrowlyst.*` and `urbangrowlyst:*`.
- Docker Compose project and local Supabase project id: `urbangrowlyst`.
- Test fixture domains: `urbangrowlyst.local`, `urbangrowlyst.example`.
- `LICENSE`: do not modify.

## Task 1: Core identifier and copy rename

**Files:**
- Modify: `src/lib/api-keys/keys.ts`, `src/lib/api-keys/keys.test.ts`
- Modify: `src/lib/auth/api-context.ts`, `src/lib/auth/api-context.test.ts`, `src/lib/auth/invitations.test.ts`
- Modify: `src/lib/webhooks/sign.ts`, `src/lib/webhooks/deliver.ts`, `src/lib/webhooks/deliver.test.ts`, `src/lib/webhooks/endpoints.ts`
- Modify: `src/app/api/v1/webhooks/route.ts`, `src/app/api/media/[bucket]/[...path]/route.test.ts`
- Modify: `src/app/api/account/invitations/route.ts` (comment only in this task)
- Modify: `src/lib/themes.ts`, `src/lib/notifications/browser-notify.ts`, `src/app/(dashboard)/inbox/page.tsx`, `src/components/flows/flow-editor-shell.tsx`, `src/components/flows/shared.tsx`
- Modify: `src/components/settings/browser-notifications-card.tsx`, `src/components/settings/invite-member-dialog.tsx`
- Modify: `src/lib/whatsapp/meta-error-explain.ts`, `src/lib/whatsapp/meta-error-explain.test.ts`, `src/lib/whatsapp/template-webhook.ts`, `src/lib/whatsapp/registration.test.ts`, `src/lib/whatsapp/waba-pairing.test.ts`
- Modify: `src/app/api/whatsapp/webhook/route.test.ts`, `src/app/api/whatsapp/templates/[id]/route.test.ts`
- Modify: `src/app/api/agency/**` tests, `src/lib/agency/allowlist.test.ts`
- Modify: `scripts/seed-cake-demo.mjs`, `docker-compose.yml`, `supabase/config.toml`
- Modify comments only: `supabase/migrations/011`, `013`, `015`, `017`, `021`, `024`, `026`, `028`, `030`
- Overlap (preserve user hunks): `src/app/api/whatsapp/config/route.ts` (comment only), `docs/public-api.md` (covered in Task 4), `mcp-server/src/client.ts` (covered in Task 3)

**Steps:**
- [ ] Update `API_KEY_PREFIX` to `ug_live_`, its explanatory comments, and all test fixtures/comments that embed the old prefix.
- [ ] Rename webhook header literals in delivery and tests, and update signing/route/endpoint comments.
- [ ] Rename browser persistence keys/events/notification tag to `urbangrowlyst.*` / `urbangrowlyst:*`.
- [ ] Update user-facing error copy and inline comments to UrbanGrowlyst.
- [ ] Rename test fixture emails/URLs/app names to UrbanGrowlyst equivalents; rewrite the security-advisory comment so it keeps the GHSA id without the old internal advisory labels.
- [ ] Rename Docker Compose project and Supabase local project id; update migration comments only (no SQL/schema changes).
- [ ] Run focused tests for keys, webhooks, API context, invitations, agency allowlist, and WhatsApp error copy.
- [ ] Stage only brand changes. For the overlap in `src/app/api/whatsapp/config/route.ts`, keep the user's rate-limit hunk unstaged by staging a blob built from `HEAD` plus only the comment rename.

## Task 2: Invite-link base URL fallback (TDD)

**Files:**
- Create: `src/lib/auth/invite-base-url.ts`
- Create: `src/lib/auth/invite-base-url.test.ts`
- Modify: `src/app/api/account/invitations/route.ts`

**Steps:**
- [ ] Write failing tests for: explicit `NEXT_PUBLIC_SITE_URL` wins and trims trailing slashes; `X-Forwarded-Host` + proto; `Host` + request protocol; no request host falls back to the request origin (never an external domain); allow-list rejection warns and falls back to the first allowed host with `https://`; untrusted forwarded proto is normalized to `https`/`http`.
- [ ] Run the new test file and confirm it fails because the module does not exist.
- [ ] Implement and export `resolveInviteBaseUrl(request: Request): string` in `src/lib/auth/invite-base-url.ts`; keep warnings in the resolver. Preserve existing explicit-env and allow-list semantics while removing the hard-coded external fallback.
- [ ] Refactor `src/app/api/account/invitations/route.ts` to call the helper; update comments; remove the old fallback URL entirely.
- [ ] Re-run the test file; confirm green.

## Task 3: MCP server rename

**Files:**
- Modify: `mcp-server/package.json`, `mcp-server/package-lock.json`, `mcp-server/server.json`, `mcp-server/glama.json`, `mcp-server/.env.example`
- Modify: `mcp-server/src/client.ts` (overlap), `config.ts`, `index.ts`, `tools/*.ts`
- Modify: `mcp-server/README.md`, `docs/mcp.md`
- Update import/class references only in untracked `src/lib/mcp-server-client.test.ts` (leave untracked/uncommitted)

**Steps:**
- [ ] Rename package metadata, registry name, repository URLs, bin, keywords, maintainer, and lockfile root entries to UrbanGrowlyst.
- [ ] Rename env var reads/messages to `URBANGROWLYST_*`; rename classes to `UrbanGrowlystClient` / `UrbanGrowlystApiError`; update log/error copy.
- [ ] Update the untracked client test's imports and identifiers to the renamed classes so the suite keeps working; do not stage it.
- [ ] Rewrite MCP docs to run from the local build rather than claiming an npm publication; document the new env vars, `ug_live_` keys, and headers.
- [ ] Run the focused MCP client test; run root typecheck (it excludes `mcp-server`; note that separately).
- [ ] Stage only brand changes for `mcp-server/src/client.ts` using a blob built from `HEAD` plus the renames, so the user's unposted-body validation hunk stays uncommitted.

## Task 4: Docs, metadata, and repo templates

**Files:**
- Rewrite: `README.md`, `CONTRIBUTING.md`
- Modify: `CHANGELOG.md`, `package.json`, `docs/auth-emails.md`, `docs/docker.md`, `docs/multi-waba.md`, `docs/public-api.md` (overlap), `docs/whatsapp-connection-troubleshooting.md`
- Modify: `.github/CODEOWNERS`, `.github/CODE_OF_CONDUCT.md`, `.github/SECURITY.md`, `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/*.yml`
- Delete: `.github/assets/hostinger-deploy.png`
- Modify: `.env.example` comments

**Steps:**
- [ ] Rewrite `README.md` as UrbanGrowlyst: accurate feature list, quick start, local docs index, stack, contributing, MIT license; link only to the UrbanGrowlyst repo and in-repo docs. Remove third-party site links, badges, affiliate/referral blocks, upstream comparison, and template/fork framing.
- [ ] Rewrite `CONTRIBUTING.md` for a normal UrbanGrowlyst repo: local setup, test/typecheck/lint commands, issue/PR guidance, private security flow, MIT licensing. Remove template/upstream workflow.
- [ ] Update `package.json` author, homepage, repository, bugs to UrbanGrowlyst / `kayyp2005-bit/urbangrowlyst`.
- [ ] Update docs and changelog: new product name, `ug_live_` examples, `X-UrbanGrowlyst-*` headers, plain issue references (no broken/foreign links), no external site/docs URLs.
- [ ] For `docs/public-api.md` (dirty), edit the working file while keeping the user's consent paragraph, then stage a blob built from `HEAD` plus only the rebrand edits.
- [ ] Update `.github` contacts/URLs to `kayyp2005-bit/urbangrowlyst` and GitHub security advisories; remove third-party emails; keep contributor covenant with GitHub-based reporting.
- [ ] Update `.env.example` comments only; do not print or modify other env files.
- [ ] Delete the unused third-party deploy image.
- [ ] Update spec wording so the only tracked file naming the original copyright holder is `LICENSE`.

## Task 5: Verification and commit

**Steps:**
- [ ] Search tracked files for any legacy brand/owner/site token; only `LICENSE` may remain. Also check untracked repo files for stray legacy identifiers.
- [ ] Run focused tests, then full `npm run test`, `npm run typecheck`, `npm run lint`.
- [ ] Verify `git diff --cached --name-only` contains only intended rebrand files/hunks; commit with no path arguments.
- [ ] Confirm `git status --short` still shows exactly the 22 pre-existing modified files and 3 untracked files, with the untracked MCP client test still untracked.
- [ ] Reload the running app in the browser; confirm UrbanGrowlyst branding and zero console errors.
- [ ] Push `main` to `origin` if the user's established flow still applies, then verify the remote commit.
