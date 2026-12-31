# Add client from the Agency Console — short design

**Date:** 2026-12-31
**Status:** Approved in conversation ("whatever would be great" after the proposed approach).

## Intent and why

The Agency Console can manage existing workspaces, but new clients only appear after someone signs up themselves. An agency administrator should be able to onboard a new client directly from `/agency` and hand the owner a working login without depending on email delivery (SMTP is still pending).

## Goals

- An **Add client** button on the Agency Console opens a small form: workspace / shop name, owner full name, owner email.
- Submitting creates the workspace and owner login immediately, with email confirmed and a server-generated temporary password.
- The temporary password is shown once with a copy button; the new workspace appears in the list and links to its workspace page.
- Plan, monthly fee, paid-until date and payments remain on the existing workspace detail page.
- Only agency administrators can create clients, and duplicate emails return a clear error.

## Non-goals

- No email invitation flow, no signup or login changes.
- No plan, fee or payment fields in the add form.
- ~~No hard-delete client flow.~~ Superseded on 2026-12-31: a **Delete client** flow (danger zone on the workspace detail page, backed by `DELETE /api/agency/accounts/[id]`) now removes the workspace and its member logins together, while refusing to delete the caller's own or another agency administrator's workspace.
- No database migration (the existing `handle_new_user` trigger creates the account and owner profile).

## Approaches considered

1. **Immediate owner login with a temporary password (chosen).** Works today with the service-role admin API and no email dependency. Mirrors the existing "Reset owner password" flow: generate a strong temporary password, show it once, and let the owner change it later in Settings.
2. **Email an invite link.** Cleaner for the owner, but depends on Supabase SMTP, which is not configured yet. Rejected for now.
3. **Create an empty workspace without a login.** `accounts.owner_user_id` is required and a placeholder owner creates confusing orphan logins. Rejected.

## Design

- **API:** `POST /api/agency/accounts` (same route as the list).
  - `requireAgencyAdmin()`, then per-admin rate limit (`RATE_LIMITS.adminAction`).
  - Validate body with a pure `validateCreateClientInput`: workspace name required (trimmed, max 80), owner name required (trimmed, max 80), owner email required (valid basic email, normalised to lowercase, max 254).
  - Create the auth user with `supabaseAdmin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } })`.
  - Confirm the trigger produced the owner profile and account; rename the account to the workspace name. If bootstrap failed, delete the just-created auth user and return an error.
  - Duplicate email maps to `409` with a clear "login already exists" message.
  - Return `201` with `{ account: { id, name }, owner: { name, email }, password }`; never log the password.
  - Reuse the temporary-password generator from the reset-password route via a small shared helper so both routes stay consistent.
- **UI:** New `AddClientDialog` client component rendered from `/agency`, triggered by an **Add client** button beside **Refresh**. On success it swaps to a "Client created" step showing the owner email, the temporary password (read-only input + copy), a link to `/agency/[id]`, and a **Done** button. Closing resets the form and reloads the list.
- **Copy and i18n:** New labels live under the existing `Agency` namespace in all four message files (`en`, `es`, `pt`, `ko`) to keep catalogue parity.
- **Types:** Add create-client request/response types to `src/lib/agency/types.ts`.

## What is left to the builder

- Exact field labels, helper text and error strings in all four locales.
- Whether to extract the temp-password generator and its tests.
- Verification coverage: route tests, validation tests, typecheck, lint, full tests, build, and browser check of the dialog/dark/light/dashboard layout if a signed-in agency-admin preview session is available.
