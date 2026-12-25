# WhatsApp Ban-Prevention Guardrails Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add four guardrails so UrbanGrowlyst customers' WhatsApp numbers are not banned by Meta: automatic STOP/opt-out handling, explicit contact consent tracking with a broadcast gate, automatic bulk-send pausing on health/limit problems with a red banner, and broadcast pacing plus a failure circuit breaker and a server-side 24-hour window check for free-form messages.

**Architecture:** A single migration (`075_ban_guardrails.sql`) adds consent columns to `contacts` and health/pause columns to `whatsapp_config`. Pure helper modules (`consent.ts`, `send-health.ts`, `broadcast-guard.ts`, `send-window.ts`) hold the rules so they are unit-testable; existing send, webhook, broadcast, audience, and health-route code calls those helpers at the points where messages leave the system. UI surfaces add a consent selector to contact create/edit and CSV import, show a red dashboard banner when sending is paused, and stop the browser broadcast loop without marking remaining recipients failed.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Supabase/Postgres migrations + RLS, Vitest, next-intl, Tailwind/shadcn UI, Meta WhatsApp Cloud API.

**Spec:** Approved design from this conversation (2026-12-25): official Meta Cloud API only; approved templates for business-initiated messages; respect STOP/opt-outs and consent; monitor quality and messaging limits; no `.env` reads and no secret printing.

## Global Constraints

- Never open or print `.env` / `.env.local` secrets; tests use fake credentials only.
- Keep every change on branch `feat/ban-guardrails`; do not push or merge to `main` without explicit user instruction.
- Existing migrations are immutable; next migration file is `supabase/migrations/075_ban_guardrails.sql`.
- All new migrations must be idempotent (`IF NOT EXISTS` guards, constraint checks in `DO $$` blocks).
- Do not manually write trigger-owned broadcast count columns (migrations 003/005).
- Only explicit `opt_in_status = 'opted_in'` with `do_not_contact = false` may receive broadcasts.
- `do_not_contact = true` or `opt_in_status = 'opted_out'` blocks every outbound message (manual, template, automation, flow, broadcast).
- Free-form messages (text, media, interactive) require a customer inbound message in the same conversation within the last 24 hours; templates do not.
- Tests must fail before the implementation and pass after; run the full Vitest suite, typecheck, ESLint, and production build before the final report.

## Review Focus

- A contact who replied STOP and then gets added to a tagged/CSV/custom-field audience must be excluded from both the preview count and the actual send.
- A broadcast started before a STOP is processed must skip that contact at delivery time rather than relying only on the audience query.
- A free-form automation or inbox send at 24h+1m must be rejected server-side even if the browser timer is stale.
- A healthy phone whose browser or server fan-out hits repeated Meta limit errors must pause sending, leave remaining recipients pending, and block the next batch until the cooldown expires.
- Existing contacts created before migration 075 default to `unknown` and therefore are not broadcast-eligible until explicitly marked opted in.

---

### Task 1: Schema + pure guardrail helpers

**Files:**
- Create: `supabase/migrations/075_ban_guardrails.sql`
- Create: `src/lib/whatsapp/consent.ts`
- Create: `src/lib/whatsapp/send-health.ts`
- Create: `src/lib/whatsapp/broadcast-guard.ts`
- Create: `src/lib/whatsapp/send-window.ts`
- Create tests: `src/lib/whatsapp/consent.test.ts`, `src/lib/whatsapp/send-health.test.ts`, `src/lib/whatsapp/broadcast-guard.test.ts`, `src/lib/whatsapp/send-window.test.ts`
- Modify: `src/types/index.ts` (Contact consent fields, BroadcastSend interruption type lives in hook)

**Interfaces:**
- `consent.ts`:
  - `type OptInStatus = 'unknown' | 'opted_in' | 'opted_out'`
  - `isContactSuppressed(c: { opt_in_status?: string | null; do_not_contact?: boolean | null }): boolean`
  - `isContactOptedIn(c): boolean` (`opt_in_status === 'opted_in' && do_not_contact !== true`)
  - `isOptOutMessage(text: string | null | undefined): boolean` (exact, case-insensitive STOP/STOPALL/UNSUBSCRIBE/CANCEL/END/QUIT/OPT OUT/OPT-OUT, optional surrounding punctuation)
  - `consentFieldsForStatus(status: OptInStatus, prev?: { opt_in_at?: string | null; opt_out_at?: string | null }, now?: Date): { opt_in_status: OptInStatus; do_not_contact: boolean; opt_in_at: string | null; opt_out_at: string | null }`
  - `applyInboundOptOut(db, accountId, contactId, text, now?): Promise<boolean>` — updates contact only when `isOptOutMessage`; throws on DB error.
  - messages: `CONTACT_OPTED_OUT_MESSAGE`, `CONSENT_REQUIRED_MESSAGE`.
- `send-health.ts`:
  - `SEND_PAUSED_CODE = 'sending_paused'`, `SEND_PAUSED_MESSAGE`.
  - `evaluateSendingHealth(row, now?): { allowed: true } | { allowed: false; code: 'sending_paused'; reason: string }` checks active `sending_paused_at` (expired if `sending_paused_until <= now`), `health_state === 'disconnected'`, `health_quality === 'RED'`.
  - `isRateLimitError(err: unknown): boolean` (MetaApiError code set `4,17,32,613,80007,130429,131048,131056`, httpStatus 429, or regex).
  - `refreshSendingHealth(db, accountId, config, opts?): Promise<{allowed; reason?}>` — reads snapshot; if fresh (<5 min) evaluates it; otherwise calls `getPhoneNumberHealth`, maps with `parseQualityRating`, persists snapshot and auto-pause/clear for quality, returns evaluation. On Meta lookup failure logs and falls back to stored snapshot (does not throw).
  - `pauseForRateLimit(db, accountId, reason, now?): Promise<void>` — persists `sending_paused_until = now + 30 min`, code `rate_limit`.
- `broadcast-guard.ts`:
  - constants `BROADCAST_BATCH_SIZE = 5`, `BROADCAST_BATCH_DELAY_MS = 2000`, `SERVER_BROADCAST_SEND_DELAY_MS = 200`, `BROADCAST_MAX_CONSECUTIVE_FAILURES = 5`, `BROADCAST_MIN_SAMPLE_FOR_RATE = 10`, `BROADCAST_MAX_FAILURE_RATE = 0.5`.
  - `initBreaker()`, `recordBreaker(state, { ok, pauseWorthy?, error? })` → `{ attempts, failures, consecutiveFailures, tripped, tripReason }`; trips on pause-worthy error, 5 consecutive failures, or ≥10 attempts with ≥50% failures. `tripBreaker(reason)` helper optional.
- `send-window.ts`:
  - `SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000`, `WINDOW_CLOSED_CODE = 'window_closed'`, `WINDOW_CLOSED_MESSAGE`.
  - `hasOpenServiceWindow(db, conversationId, now?): Promise<boolean>` selects a `messages` row with `sender_type='customer'`, `created_at >= cutoff`, limit 1; throws on query error? At least logs and returns false on error (fail closed).
  - `assertOpenServiceWindow(db, conversationId, now?)` throws `SendMessageError`-compatible? To avoid circular import, return boolean and let callers throw.

**Steps:**
- [x] Write failing unit tests for pure helpers (consent, stop keywords, health evaluation, breaker transitions, window query stub).
- [x] Run `npx vitest run <test files>`; verify failure due missing modules/exports.
- [x] Add migration 075 and helper modules, extend `Contact` type.
- [x] Re-run focused tests to green.

**Migration contents:**
- `contacts`: `opt_in_status text NOT NULL DEFAULT 'unknown'`, `do_not_contact boolean NOT NULL DEFAULT false`, `opt_in_at timestamptz`, `opt_out_at timestamptz`; checks `opt_in_status IN ('unknown','opted_in','opted_out')`, and `opt_in_status <> 'opted_out' OR do_not_contact = true`; partial index on `(account_id)` where `opt_in_status = 'opted_in' AND do_not_contact = false`.
- `whatsapp_config`: `health_state text`, `health_quality text`, `health_checked_at timestamptz`, `sending_paused_at timestamptz`, `sending_paused_until timestamptz`, `sending_pause_code text`, `sending_pause_reason text`; checks for quality values and pause code values. No new grants needed: contacts table grants cover new columns; `whatsapp_config` writes remain service-role only after migration 067.

---

### Task 2: Contact consent in public API, contact UI, and CSV import

**Files:**
- Modify: `src/lib/api/v1/contacts.ts`, `src/app/api/v1/contacts/route.ts`, `src/app/api/v1/contacts/[id]/route.ts`
- Modify: `src/components/contacts/contact-form.tsx`, `src/components/contacts/contact-detail-view.tsx`, `src/components/contacts/import-modal.tsx`
- Modify: `src/lib/contacts/parse-contact-csv.ts`, `src/lib/broadcast-csv.ts`, `src/lib/broadcast-audience.ts`
- Tests: `src/lib/contacts/parse-contact-csv.test.ts`, `src/lib/broadcast-csv.test.ts`, `src/lib/broadcast-audience.test.ts`, v1 contact route tests, and new `src/lib/whatsapp/consent-api.test.ts` if serializer tested directly.

**Interfaces:**
- `ApiContact` adds `opt_in_status`, `do_not_contact`, `opt_in_at`, `opt_out_at`; `ContactInput` accepts optional `opt_in_status`, `do_not_contact`; POST `/api/v1/contacts` and PATCH `/api/v1/contacts/[id]` validate/apply them using `consentFieldsForStatus` so opt-out always sets `do_not_contact = true` and timestamps.
- `ParsedContactRow` adds `optInStatus: OptInStatus`; CSV accepts header aliases `opt_in`, `opted_in`, `consent`, `opt_in_status` with yes/true/1/opted_in → opted_in, no/false/0/opted_out/stop/unsubscribed → opted_out, blank/other → unknown; `ParseContactCsvResult` adds `hasOptInColumn`.
- CSV import writes consent fields on insert and, when the opt-in column exists, updates matched existing contacts' consent fields (never overwriting with `unknown` unless column explicitly says unknown? Ruling: blank/absent column leaves existing status untouched; explicit falsey/truthy values update).
- `CsvAudienceRow` carries optional `optInStatus`; `upsertCsvContacts` includes it on insert and uses the explicit CSV status to update an existing contact when supplied; `resolveAudienceContacts` and `countAudience` only return/count `isContactOptedIn` contacts (for explicit statuses; legacy fixture update).
- Contact create/edit forms: add a labeled select “WhatsApp consent” with unknown / opted in / opted out; persist via `consentFieldsForStatus`.

**Steps:**
- [x] Add failing tests: CSV parses opt_in yes/no, broadcast CSV preserves it, audience excludes unknown/opted_out and counts only opted_in, v1 serializer exposes fields and PATCH clears/updates consent consistently.
- [x] Run focused tests to verify RED.
- [x] Implement API/CSV/audience/UI changes.
- [x] Update existing fixtures in audience/import tests to mark test contacts `opt_in_status: 'opted_in'` where they represent sendable contacts.
- [x] Focused tests green.

---

### Task 3: Inbound STOP/opt-out handling in webhook

**Files:**
- Modify: `src/app/api/whatsapp/webhook/route.ts`
- Test: `src/lib/whatsapp/consent.test.ts` plus add an integration test in `src/app/api/whatsapp/webhook/route.test.ts` for STOP suppressing dispatches and updating contact.

**Interface/behavior:**
- In `processMessage`, after content parsing and before message upsert/idempotency return (so Meta retries also apply it), detect opt-out text (use parsed text; include quick-reply button/list titles when present). If opt-out:
  - call `applyInboundOptOut(supabaseAdmin(), accountId, contactRecord.id, text)`; if DB update fails, throw so webhook returns non-2xx and Meta retries (update happens before duplicate short-circuit).
  - after inserting/bumping message, skip `flagBroadcastReplyIfAny` (or leave? ruling: skip), skip flows, automations, and AI auto-reply. Still dispatch `message.received` webhook event? Ruling: yes, event consumers should see the inbound message; no outbound bot action.
- Non-opt-out path unchanged.

**Steps:**
- [x] Add failing test that a STOP inbound message updates contacts with `{ opt_in_status:'opted_out', do_not_contact:true, opt_out_at }` and does not call `dispatchInboundToFlows`, `runAutomationsForTrigger`, or `dispatchInboundToAiReply`.
- [x] Run webhook test RED.
- [x] Implement helper call + dispatch guard.
- [x] Run webhook test GREEN and existing webhook tests.

---

### Task 4: Outbound send gates (DNC, broadcast consent, 24h window)

**Files:**
- Modify: `src/lib/whatsapp/send-message.ts`
- Modify: `src/lib/whatsapp/engine-send.ts`, `src/lib/flows/meta-send.ts`
- Modify: `src/lib/whatsapp/send-window.ts` as needed
- Tests: `src/lib/whatsapp/send-message.test.ts`, `src/lib/automations/meta-send.test.ts`, `src/lib/whatsapp/engine-send.test.ts` (new if helpful), `src/lib/whatsapp/send-window.test.ts`

**Behavior:**
- `sendMessageToConversation`: after loading conversation + contact and resolving target (or before config read? Ruling: check consent/window immediately after loading contact, before config/Meta), reject suppressed contact with `SendMessageError('contact_opted_out', CONTACT_OPTED_OUT_MESSAGE, 403)`. For non-template types require `hasOpenServiceWindow(db, conversationId)`; otherwise throw `SendMessageError('window_closed', WINDOW_CLOSED_MESSAGE, 409)`. Templates still allowed for non-suppressed contacts.
- `resolveEngineRecipient`: select `id, phone, wa_user_id, opt_in_status, do_not_contact`; if suppressed throw `Error(CONTACT_OPTED_OUT_MESSAGE)`.
- `engineSendBase` (covers flows + AI auto-reply text/media/interactive): after recipient resolution and before credential load/send, check `hasOpenServiceWindow(db, args.conversationId)`; if closed throw `Error(WINDOW_CLOSED_MESSAGE)`.
- Existing send-message tests: update conversation/contact fixtures to `opt_in_status: 'unknown', do_not_contact: false` (non-suppressed) and stub messages customer inbound for free-form sends; add explicit tests for opted-out rejection and closed window.
- Existing `meta-send.test.ts`: stub contacts include consent fields and messages DB returns a recent customer row; add tests DNC and closed window fail before Meta send.

**Steps:**
- [x] Add failing tests for (a) opted-out manual send rejected, (b) free-form send with no recent customer message rejected, (c) template send with open/closed window allowed if not suppressed, (d) flow engine message outside window rejected before Meta.
- [x] Run focused tests RED.
- [x] Implement gates and update mock fixtures.
- [x] Run focused tests GREEN, then existing related tests.

---

### Task 5: Broadcast gates, pacing, circuit breaker, and resume enforcement

**Files:**
- Modify: `src/lib/whatsapp/broadcast-core.ts`, `src/lib/whatsapp/broadcast-resume.ts`, `src/hooks/use-broadcast-sending.ts`
- Modify: `src/app/api/whatsapp/broadcast/route.ts`, `src/app/api/whatsapp/broadcast/[id]/resume/route.ts`, `src/app/api/v1/broadcasts/route.ts` (response counts)
- Modify: `src/components/broadcasts/step4-schedule-send.tsx` / `src/app/(dashboard)/broadcasts/new/page.tsx` for paused/interruption messaging
- Tests: `src/lib/whatsapp/broadcast-core.test.ts`, `src/lib/whatsapp/broadcast-resume.test.ts`, `src/lib/whatsapp/broadcast-guard.test.ts`, new `src/app/api/whatsapp/broadcast/route.test.ts` if route stubbing is practical, plus v1 broadcast tests updates.

**Behavior:**
- `createBroadcast`: after resolving contacts, fetch consent for unique contact ids; keep only `isContactOptedIn`. Add `skippedNoConsent` to `CreatedBroadcastPlan`. If zero remain, throw `BroadcastError('consent_required', 'None of the recipients have opted in...', 400)`. Preflight health with admin/API db and config; if blocked throw `BroadcastError('sending_paused', reason, 423)`. RPC gets only consented recipients. Public v1 response includes `skipped_no_consent`.
- `BroadcastPlan.planned` adds `contactId: string`; `deliverBroadcast`:
  - Preflight health via `refreshSendingHealth`; if blocked leave recipients pending and finalize/return (do not send).
  - For each recipient: if `contactId` exists, query contact consent; if missing/suppressed stamp failed with reason `'Recipient has not opted in to WhatsApp messages'` / opted-out text and continue. (Plan always has contactId from create/resume; optional for backwards-compatible test fixtures.)
  - Server pacing: `await sleep(SERVER_BROADCAST_SEND_DELAY_MS)` between sends; inject optional sleep/deps? Keep exported `sleep` helper or use injectable `deliveryDeps`? Prefer `await new Promise` guarded; tests can set `vi.useFakeTimers` or test pure guard. Ruling: add optional `options?: { now?: Date; paceMs?: number }` to deliverBroadcast so tests pass `paceMs: 0`.
  - Circuit breaker per outcome: `pauseWorthy` from `isRateLimitError`; on trip call `pauseForRateLimit` when pause-worthy (or pause with reason?) and stop loop leaving unprocessed pending; call finalizeBroadcastStatus. If trip due failure rate/consecutive non-rate-limit errors, still stop and leave pending; optionally persist general pause reason? Ruling: persist pause for any tripped breaker with code `rate_limit`? Better add `sending_pause_code = 'rate_limit'` only for rate limit; for circuit failure streak call `pauseForRateLimit` with reason and code `rate_limit`? That would block 30 min; acceptable. Or code `'circuit_breaker'` not in check constraint. Keep code `'rate_limit'` named but reason text generic; or add `'failure_rate'` to check. Choose check allows `quality_red`,`disconnected`,`rate_limit`,`failure_streak`; helper `pauseSending(db, accountId, code, reason, until)` generic. `pauseForRateLimit` wraps code rate_limit. Breaker trip due failure streak persists code `failure_streak`, pausedUntil = now + 30 min. Good.
- `planBroadcastResume`: select contact `id, phone, opt_in_status, do_not_contact`; rows with missing/opted-out/unknown consent are stamped failed with clear error and counted in `blockedNoConsent`; only opted-in+phone rows sendable. If zero sendable/remaining and blocked exist, throw `BroadcastError('consent_required', ...)`. Return `blockedNoConsent`. Preflight? Resume route calls deliverBroadcast which preflights; plan can skip health check.
- `/api/whatsapp/broadcast` route:
  - After parsing and loading config/template, preflight health using `refreshSendingHealth`; if blocked return 423 `{ code:'sending_paused', error: reason }`.
  - Batch-load contacts for normalized recipient phones scoped to account, map by phone_normalized. For each recipient: if no matching contact or `!isContactOptedIn(contact)` mark failed with clear consent error without sending. For duplicates? Caller hook already dedupes contacts; direct callers get per-phone results.
  - Initialize `initBreaker`; on each actual send outcome record `{ok, pauseWorthy: isRateLimitError(error), error}`. On trip: call `pauseSending` (rate_limit if pauseWorthy else failure_streak), then for remaining recipients push failed results with trip reason (so all results present), set `paused: true, pause_reason`; response 200. Pace between sends via short sleep (tests mock timers or inject? Route test can just have 1-2 recipients; sleep 200ms acceptable but slower; use `SERVER_BROADCAST_SEND_DELAY_MS` and in test use fake timers or set delay 0 via env? Keep 50ms? Ruling: const 150ms; route test can `vi.useFakeTimers()`? Async route loop with fake timers tricky. Better route helper accepts optional deps? Simpler route test with two recipients adds 150ms, fine.)
  - On success response remains `{success,total,sent,failed,results,paused:false}`.
- `use-broadcast-sending.ts`:
  - Import `BROADCAST_BATCH_SIZE`, `BROADCAST_BATCH_DELAY_MS`, `initBreaker`, `recordBreaker`.
  - `BroadcastSendInterruption` union adds `'sending_paused' | 'circuit_breaker'`.
  - Preflight fetch `/api/whatsapp/health` after user/account resolved and before resolving audience; if response has `sendingPaused` or `state === 'disconnected'` or `quality === 'RED'`, throw `Error(reason ?? ...)` (no broadcast row created).
  - Before each batch keep lease; inner fetch: parse `data`; if `res.status === 423 || data.code === 'sending_paused'`, throw internal `SendingPausedInterrupted(data.error)`; outer catch sets `interruption='sending_paused'` and breaks without stamping batch.
  - Apply batch results then feed each result into breaker (`ok: status==='sent'`, `pauseWorthy: /rate.?limit|too many|429|spam/i.test(error)`? Server response could include `paused` flag; breaker trip reason from server. Better after applying results: record each; if `data.paused` or breaker tripped, set interruption='circuit_breaker' (or 'sending_paused' if data.paused) and break. Keep `tripReason` in breaker.
  - Batch size 5, delay 2000ms.
  - Finalize only when no interruption; pending rows remain pending on guardrail interruption so Resume can continue after cooldown.
- Wizard page: handle new interruptions with toasts (use existing translation keys where possible or new keys) and still route to detail page.

**Steps:**
- [x] Add failing pure tests for breaker and core/mock tests for createBroadcast consent filter + health block, deliverBroadcast skip opted-out + stop on breaker leaving pending, resume skips blocked contact, route preflight 423 + consent failure + rate-limit pause.
- [x] Run focused tests RED.
- [x] Implement core/resume/route/hook/UI changes and update existing test fixtures/mocks.
- [x] Focused tests GREEN.

---

### Task 6: Health route persistence, auto-pause, red banner

**Files:**
- Modify: `src/app/api/whatsapp/health/route.ts`, `src/lib/whatsapp/phone-health.ts`
- Create: `src/components/dashboard/whatsapp-health-banner.tsx`
- Modify: `src/components/dashboard/whatsapp-health-chip.tsx`, `src/app/(dashboard)/dashboard-shell.tsx`
- Modify: `messages/en.json`, `es.json`, `ko.json`, `pt.json` (new banner/consent/broadcast strings)
- Tests: `src/app/api/whatsapp/health/route.test.ts`, `src/lib/whatsapp/send-health.test.ts`

**Behavior:**
- `PhoneHealth` adds optional `sendingPaused?: boolean`, `sendingPauseReason?: string | null`.
- `GET /api/whatsapp/health`:
  - After fetching live health, compute `quality` and `limit`.
  - Derive pause update (via pure helper in send-health.ts `deriveHealthPauseUpdate({healthState, quality, currentPauseCode, currentPauseUntil, now})`): if connected and quality `'RED'` → set pause code `'quality_red'`, reason; if disconnected/unusable? configured status disconnected handled before fetch; if connected and quality not RED and current pause code is `'quality_red'` → clear pause. Don't clear `'rate_limit'`/`'failure_streak'` or active `'disconnected'` pauses based on a healthy quality check unless code is quality_red. For lookup failure: update `health_checked_at`? Keep snapshot unchanged, return unavailable with `sendingPaused` from stored config? Existing tests expect `{state:'unavailable', displayPhoneNumber:null, quality:'UNKNOWN', limit:null}` exactly; optional fields undefined if omitted. Only include `sendingPaused` fields when paused or true? Ruling: include `sendingPaused` boolean on all connected responses; existing `toEqual` tests update accordingly. On unavailable include if persisted paused.
  - Persist via `supabaseAdmin().from('whatsapp_config').update(...).eq('account_id', accountId)` (best-effort catch log). Config select includes health snapshot columns.
  - For not-configured/disconnected: return state disconnected plus `sendingPaused` if snapshot paused? Default false.
  - Cache header: change to `private, no-store`? Pause status should update immediately; health poll cache max-age 300 would delay banner/wizard. Ruling: change to `Cache-Control: private, max-age=60` so paused/health changes reflect within a minute; tests expecting max-age=300 update. Browser fetch may cache? fetch default uses HTTP cache; max-age=60 okay. Could set `no-store` for safety; extra Meta call per dashboard mount only, rate-limited per user. Use `private, max-age=60`.
- Red banner component:
  - `WhatsAppHealthBanner` client component fetches `/api/whatsapp/health` on mount (and maybe every 60s? Once sufficient; add visibility refetch optional). Renders null when not paused and quality !== RED and state !== disconnected? Show red banner when `sendingPaused || quality === 'RED' || state === 'disconnected'`; if not configured? state disconnected always shows red "WhatsApp is not configured or disconnected"? That could be noisy for accounts without WhatsApp; only show if `sendingPaused` true OR (state==='connected' && quality==='RED') OR state==='disconnected' && paused? Requirement red banner for paused/quality issue. Ruling: show when `sendingPaused === true || (state === 'connected' && quality === 'RED') || (state === 'unavailable' && sendingPaused)`. Health route sets `sendingPaused: true` for connected quality RED. If state disconnected for configured disconnected, health route can set `sendingPaused` from row? Config status isn't necessarily paused. Keep banner on `sendingPaused` or connected RED. Message: `pausedReason ?? t('pausedBanner')`, role alert, red classes, link to Settings WhatsApp. Place inside dashboard-shell right above `<main>` or inside main top. Inspect shell layout to place; ensure doesn't break layout.
- Update chip to also display paused indicator? If `health.sendingPaused` use red dot and label includes paused text; or banner covers. Minimal: chip dot RED when paused and title reason.

**Steps:**
- [x] Add failing tests in `send-health.test.ts` for `deriveHealthPauseUpdate` and route tests for RED auto-pause persist, recovery clear, rate-limit pause not cleared.
- [x] Run focused tests RED.
- [x] Implement route/helper/UI/messages.
- [x] Focused tests GREEN and existing route tests updated.

---

### Task 7: Full verification, review, and commit

- [x] Run `npm test` (full Vitest), `npm run typecheck`, `npm run lint`, `npm run build`; fix all failures.
- [x] Review `git diff` for secrets, unrelated changes, migration idempotency, and RLS/grant safety.
- [x] Update plan checkboxes and ledger `.superpowers/sdd/2026-12-25-ban-guardrails/progress.md`.
- [x] Commit all changes on `feat/ban-guardrails` with clear message.
- [x] Report exact verification results and branch/commit to user in plain English; do not merge/push without explicit user instruction.
