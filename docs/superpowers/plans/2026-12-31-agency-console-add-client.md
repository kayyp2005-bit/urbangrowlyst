# Agency Console Add Client Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an agency administrator create a new client workspace and owner login directly from the Agency Console and hand the owner a temporary password.

**Architecture:** `POST /api/agency/accounts` validates input, creates a confirmed auth user with a generated temporary password through `supabaseAdmin().auth.admin.createUser`, lets the existing `handle_new_user` trigger create the account and owner profile, renames the account to the workspace name, and cleans up if any step fails. A new `AddClientDialog` on `/agency` calls it and shows the password once.

**Tech Stack:** Next.js 16 route handlers, Supabase service-role admin client, Vitest, React 19, next-intl, Base UI dialog, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-31-agency-console-add-client-design.md`

## Global Constraints

- Do not commit, push, or stage anything; leave every edit uncommitted for review.
- Never log, return in errors, or persist the temporary password outside the one-time response.
- No new packages. No database migration. No changes to the `handle_new_user` trigger.
- All new user-facing strings go under `Agency.addClient` in all four message files (`en`, `es`, `pt`, `ko`).
- Keep existing agency-admin auth (`requireAgencyAdmin`) and rate limits.
- Verification commands run sequentially: `npm run typecheck`, `npx eslint .`, `npm run test`, `npm run build`.
- Stop the dev preview server before `npm run build` and restart it after, if it was running.

## Review Focus

- Duplicate email: a second client with the same email (any case) must return 409 with a clear error and must not create an account or profile.
- Trigger/bootstrap failure: if the new auth user has no profile/account, or the workspace rename fails, the route returns 500 and removes anything it created.
- Non-admin callers (signed out, client owner, unset allowlist): 401/403, and `createUser` is never called.
- Partial input: whitespace-only names, missing fields, invalid email, over-length values, or a non-object JSON body return 400 before any auth call.
- Closing the dialog after success: the temporary password disappears and the form is reset for the next client.

---

### Task 1: Shared validation, types, and temporary-password helper

**Files:**
- Create: `src/lib/agency/password.ts`, `src/lib/agency/password.test.ts`
- Modify: `src/lib/agency/types.ts`, `src/lib/agency/validate.ts`, `src/lib/agency/validate.test.ts`, `src/app/api/agency/accounts/[id]/reset-password/route.ts`

**Interfaces:**
- Produces `generateTempPassword(): string` in `src/lib/agency/password.ts` — same format as the current reset-password generator: `Ug!` + 12 base64url chars + `9`.
- Produces in `src/lib/agency/types.ts`:
  - `AgencyCreateClientInput { workspaceName: string; ownerName: string; ownerEmail: string }`
  - `AgencyCreateClientResponse { account: { id: string; name: string }; owner: { name: string; email: string }; password: string }`
- Produces `validateCreateClientInput(body: unknown): ValidationResult<AgencyCreateClientInput>` in `src/lib/agency/validate.ts`.

- [x] **Step 1: Write failing tests.**
  - `password.test.ts`: generated password matches `/^Ug![A-Za-z0-9_-]{12}9$/`, and two calls differ.
  - `validate.test.ts`: add cases for `validateCreateClientInput`:
    - trims names and lowercases email: `{ workspaceName: '  Sugar & Crumb  ', ownerName: ' Meera Kapoor ', ownerEmail: ' Owner@Example.COM ' }` → `{ workspaceName: 'Sugar & Crumb', ownerName: 'Meera Kapoor', ownerEmail: 'owner@example.com' }`.
    - rejects non-object/array body, missing or whitespace-only `workspaceName`/`ownerName`, names over 80 chars, missing `ownerEmail`, `not-an-email`, email over 254 chars.
    - exact server messages: `workspaceName is required`, `workspaceName must be at most 80 characters`, `ownerName is required`, `ownerName must be at most 80 characters`, `ownerEmail is required`, `ownerEmail must be a valid email address`, `ownerEmail must be at most 254 characters`.
- [x] **Step 2: Run the new tests and confirm they fail** (`npx vitest run src/lib/agency/password.test.ts src/lib/agency/validate.test.ts`).
- [x] **Step 3: Implement.**
  - Move the existing `generateTempPassword` body from `reset-password/route.ts` into `src/lib/agency/password.ts` and import it there (reset-password behavior unchanged; its existing test must still pass).
  - Add the two interfaces to `types.ts`.
  - Add `validateCreateClientInput` to `validate.ts`, following the existing `ValidationResult` style; email regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
- [x] **Step 4: Run** `npx vitest run src/lib/agency/password.test.ts src/lib/agency/validate.test.ts "src/app/api/agency/accounts/[id]/reset-password/route.test.ts"` — all pass.

### Task 2: `POST /api/agency/accounts` create-client route

**Files:**
- Modify: `src/app/api/agency/accounts/route.ts`, `src/app/api/agency/accounts/route.test.ts`

**Interfaces:**
- Consumes `generateTempPassword`, `validateCreateClientInput`, `AgencyCreateClientResponse`, `RATE_LIMITS.adminAction`, `requireAgencyAdmin`.
- Produces HTTP behavior:
  - `POST /api/agency/accounts` body `{ workspaceName, ownerName, ownerEmail }`.
  - `201` + `AgencyCreateClientResponse`.
  - `400 { error }` invalid JSON/validation; `401/403` from `requireAgencyAdmin`; `409 { error: 'A login with this email already exists' }` duplicate email; `429` rate limited (`agency-create:${ctx.user.id}`); `500 { error: 'Failed to create the client workspace' }` on create/bootstrap/rename failures.

- [x] **Step 1: Extend the test harness and write failing tests** in `route.test.ts` (extend the existing hoisted mock with `createUser`, `deleteUser`, and an optional failing-tables set passed to `createFakeDb`):
  - createUser mock default simulates the trigger: inserts an `accounts` row `{ id: 'acc-new', name: ownerName, owner_user_id: user.id }` and a `profiles` row `{ user_id: user.id, full_name: ownerName, email, account_id: 'acc-new', account_role: 'owner' }`, returns `{ data: { user: { id: 'user-new', email } }, error: null }`.
  - Tests: 401 signed out / 403 client owner / 403 when `AGENCY_ADMIN_EMAILS` unset, and `createUser` not called; 400 on invalid body (e.g. bad email), `createUser` not called; 409 when `createUser` returns `{ error: { code: 'email_exists', message: 'A user with this email address has already been registered' } }` (also accepts `user_already_exists` / message containing "already been registered" or "already exists"), with no rows added; 201 success asserting trimmed names, lowercased email passed to `createUser`, `password` format, `email_confirm: true`, `user_metadata: { full_name: 'Meera Kapoor' }`, account renamed to `'Sugar & Crumb'` in the fake table, and response shape `{ account: { id: 'acc-new', name: 'Sugar & Crumb' }, owner: { name: 'Meera Kapoor', email: 'owner@example.com' }, password }`; 500 with `deleteUser('user-new')` called when no profile row exists after create; 500 with cleanup (delete account row then `deleteUser`) when the account rename fails.
- [x] **Step 2: Run** `npx vitest run src/app/api/agency/accounts/route.test.ts` — new POST tests fail.
- [x] **Step 3: Implement `POST` in `route.ts`.**
  - `requireAgencyAdmin()`, rate limit `agency-create:${ctx.user.id}` with `RATE_LIMITS.adminAction`.
  - Parse body with `await request.json().catch(() => null)` then `validateCreateClientInput`; on failure return `400 { error }`.
  - Generate password, call `admin.auth.admin.createUser({ email: value.ownerEmail, password, email_confirm: true, user_metadata: { full_name: value.ownerName } })`.
  - Map duplicate error → 409; any other error → 500 (log error without password).
  - Require a returned user id. Read `profiles.account_id` by `user_id`; if missing/error → cleanup (best-effort `deleteUser`) and 500.
  - Update `accounts.name` where `id = account_id`; on error → best-effort delete that account row, then `deleteUser`, and 500.
  - Return `201` with `AgencyCreateClientResponse`.
- [x] **Step 4: Run** the route tests — all pass, including the existing GET tests.

### Task 3: Add client dialog, console button, and translations

**Files:**
- Create: `src/components/agency/add-client-dialog.tsx`, `src/components/agency/add-client-dialog.test.tsx`
- Modify: `src/app/(dashboard)/agency/page.tsx`, `messages/en.json`, `messages/es.json`, `messages/pt.json`, `messages/ko.json`

**Interfaces:**
- `AddClientDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void })`.
- Calls `POST /api/agency/accounts` with `{ workspaceName, ownerName, ownerEmail }` (trimmed) and reads `AgencyCreateClientResponse`.
- Adds message keys under `Agency.addClient`: `button`, `title`, `description`, `workspaceLabel`, `workspacePlaceholder`, `ownerNameLabel`, `ownerNamePlaceholder`, `ownerEmailLabel`, `ownerEmailPlaceholder`, `submit`, `submitting`, `cancel`, `failed`, `doneTitle`, `doneBody`, `copyPassword`, `copied`, `openWorkspace`, `done`.

- [x] **Step 1: Add the English copy to `messages/en.json`** and mirror the same keys with natural translations in `es.json`, `pt.json`, `ko.json`. English values:
  - `button`: "Add client"
  - `title`: "Add a client"
  - `description`: "Create a new workspace and an owner login. You'll get a temporary password to share with the owner."
  - `workspaceLabel`: "Workspace name"; `workspacePlaceholder`: "e.g. Sugar & Crumb Cake Studio"
  - `ownerNameLabel`: "Owner full name"; `ownerNamePlaceholder`: "e.g. Meera Kapoor"
  - `ownerEmailLabel`: "Owner email"; `ownerEmailPlaceholder`: "owner@example.com"
  - `submit`: "Create client"; `submitting`: "Creating…"; `cancel`: "Cancel"
  - `failed`: "Could not create the client. Please try again."
  - `doneTitle`: "Client workspace ready"
  - `doneBody`: "Share the temporary password with {email} over a trusted channel. The owner can change it later in Settings."
  - `copyPassword`: "Copy password"; `copied`: "Copied"; `openWorkspace`: "Open workspace"; `done`: "Done"
- [x] **Step 2: Write a failing component test** (`add-client-dialog.test.tsx`): mock `next-intl` translations to return keys (with `{email}` interpolation for `doneBody`), mock `sonner` toast; render open dialog, fill the three fields, mock `fetch` returning 201 with a password, click submit, assert fetch URL/method/body, assert the password field shows the password once, assert `onCreated` was called, click Done and assert `onOpenChange(false)`. Add a second case where fetch returns 409 `{ error: 'A login with this email already exists' }` and the error is shown while the form stays. Run it to confirm it fails.
- [x] **Step 3: Implement `AddClientDialog`** using `Dialog`/`DialogContent`/`DialogHeader`/`DialogTitle`/`DialogDescription`/`DialogFooter` from `@/components/ui/dialog`, `Input`, `Label`, `Button` (with `buttonVariants` for the workspace link), icons `Loader2`, `Copy`, `Check`, `UserPlus` from lucide-react. Form step: three required inputs (`type="email"` for email), cancel + submit with spinner while submitting, inline `<p role="alert">` error using `payload.error || t('addClient.failed')`. Result step: `doneTitle`, `doneBody` with email, read-only password input with copy button (same clipboard pattern as `PasswordResetCard`), link to `/agency/${account.id}`, and Done. Reset all state whenever the dialog closes.
- [x] **Step 4: Wire into `/agency`** (`src/app/(dashboard)/agency/page.tsx`): add `addOpen` state, put an **Add client** primary button (`UserPlus` icon) in the header action area beside Refresh when `state !== 'forbidden'`, render `<AddClientDialog open={addOpen} onOpenChange={setAddOpen} onCreated={() => void load()} />`. Keep the Refresh loading behavior.
- [x] **Step 5: Run** `npx vitest run src/components/agency/add-client-dialog.test.tsx src/i18n/messages.test.ts` — pass.

### Task 4: Full verification

- [x] Stop the dev preview server if running.
- [x] Run sequentially: `npm run typecheck`, `npx eslint .`, `npm run test`, `npm run build` — all clean (only pre-existing warnings).
- [x] Confirm `git status --short` shows only expected modified/untracked files and nothing staged.
- [x] Restart the preview server if it was running and report results to the user in plain language.

## Verification record (2026-12-31)

- `npm run typecheck`: clean.
- `npx eslint .`: 0 errors (41 pre-existing warnings, none in the new/changed files).
- `npm run test`: 209 files / 2,268 tests passed (17 new tests: password helper 2, create-client validation 5, POST route 6, dialog views 4).
- `npm run build`: passed (exit 0); `/agency` built as a dynamic route, drafts unchanged.
- In-app browser at `http://localhost:3000/agency` (agency admin): **Add client** button visible; dialog renders all three fields in dark theme; invalid email is blocked by browser validation with no POST; Cancel and Escape close the dialog and clear the form for the next open; no console errors.
- Not exercised against the live database: no real client was created during verification (it would add a real login to the user's Supabase project). The creation path is covered by the mocked route tests.

### Ruling

- Task 3 Step 2 asked for an interactive component test. The repo's Vitest environment is `node` (no DOM), and existing component tests are server-markup only, while the Base UI dialog content is portalled. Instead of adding a DOM testing package (forbidden), the dialog was split into presentational `AddClientFormView` / `AddClientResultView` exports tested with `renderToStaticMarkup`; the interactive path (open, validate, cancel, reset) was verified in the in-app browser. Cost if wrong: interaction logic beyond open/validate/cancel (submit → result swap, copy) relies on code review and the route tests rather than an automated DOM test.
