import { NextResponse } from 'next/server'
import { requireRole, toErrorResponse } from '@/lib/auth/account'
import { sendTemplateMessage } from '@/lib/whatsapp/meta-api'
import { decrypt } from '@/lib/whatsapp/encryption'
import type { SendTimeParams } from '@/lib/whatsapp/template-send-builder'
import { resolveTemplateRow } from '@/lib/whatsapp/template-body'
import {
  sanitizePhoneForMeta,
  isValidE164,
  phoneVariants,
  isRecipientNotAllowedError,
} from '@/lib/whatsapp/phone-utils'
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from '@/lib/rate-limit'
import { getT } from '@/lib/i18n/translate'
import { isAccountBlocked } from '@/lib/agency/billing'
import {
  ACCOUNT_SUSPENDED_CODE,
  ACCOUNT_SUSPENDED_MESSAGE,
} from '@/lib/agency/constants'
import {
  CONSENT_REQUIRED_MESSAGE,
  isContactOptedIn,
} from '@/lib/whatsapp/consent'
import {
  SEND_PAUSED_CODE,
  isRateLimitError,
  pauseSending,
  refreshSendingHealth,
} from '@/lib/whatsapp/send-health'
import {
  FAILURE_STREAK_REASON,
  SERVER_BROADCAST_SEND_DELAY_MS,
  initBreaker,
  recordBreaker,
  sleep,
} from '@/lib/whatsapp/broadcast-guard'
import { supabaseAdmin } from '@/lib/flows/admin-client'
import { chunk } from '@/lib/supabase/paged-query'

const t = getT('Api')

interface BroadcastResult {
  phone: string
  status: 'sent' | 'failed'
  whatsapp_message_id?: string
  error?: string
  /** True when the send was not attempted because bulk sending paused. */
  deferred?: boolean
}

/**
 * Two input shapes are accepted:
 *
 *   NEW (preferred — supports per-recipient variable substitution):
 *     {
 *       recipients: Array<{ phone: string; params: string[] }>,
 *       template_name, template_language
 *     }
 *
 *   LEGACY (all phones receive the same params — kept so existing
 *   callers don't break):
 *     {
 *       phone_numbers: string[],
 *       template_params: string[],
 *       template_name, template_language
 *     }
 *
 * Previous implementation only supported the legacy shape, and the
 * sending hook was forced to ship every batch with `templateParams[0]`
 * — meaning every recipient got contact-0's personalization. The new
 * shape is what actually fixes that.
 */
interface NewRecipient {
  phone: string
  /** Body variable values, one per {{N}}. Legacy field. */
  params?: string[]
  /**
   * Structured per-send values (header text variable, media URL
   * override, URL/COPY_CODE button values). When set, takes
   * precedence over `params` for the body too — see
   * sendTemplateMessage for the merge rules.
   */
  messageParams?: SendTimeParams
}

export async function POST(request: Request) {
  try {
    // Requires the 'agent' role — `canSendMessages` in lib/auth/roles is
    // explicit that running broadcasts is a write operation and that
    // viewers are read-only.
    //
    // This endpoint writes NOTHING to the database: it reads the config
    // and template, then calls Meta directly. So unlike the rest of the
    // app there was no RLS policy backstopping a missing role check —
    // resolving `account_id` straight off the profile (which only needs
    // 'viewer') was the ONLY gate, and it let a viewer blast a template
    // to arbitrary phone numbers from the account's WhatsApp number.
    // Nothing about that is recoverable after the fact, so the check has
    // to happen here.
    const { supabase, accountId, userId } = await requireRole('agent')

    // Per-user broadcast budget. Note: this limits how often a user
    // can *start* a campaign, not how many messages go out inside
    // one — the fan-out loop below runs without additional gating.
    const limit = await checkRateLimit(`broadcast:${userId}`, RATE_LIMITS.broadcast)
    if (!limit.success) {
      return rateLimitResponse(limit)
    }

    // Suspended workspaces cannot run campaigns. Checked before body
    // parsing so a blocked client gets a clear 403 regardless of payload.
    if (await isAccountBlocked(supabase, accountId)) {
      return NextResponse.json(
        { error: ACCOUNT_SUSPENDED_MESSAGE, code: ACCOUNT_SUSPENDED_CODE },
        { status: 403 }
      )
    }

    const body = await request.json()
    const {
      recipients: newRecipients,
      phone_numbers,
      template_name,
      template_language,
      template_params,
    } = body

    // Normalize to a list of {phone, params} regardless of shape.
    let recipients: NewRecipient[]
    if (Array.isArray(newRecipients) && newRecipients.length > 0) {
      recipients = newRecipients
    } else if (Array.isArray(phone_numbers) && phone_numbers.length > 0) {
      const shared: string[] = Array.isArray(template_params)
        ? template_params
        : []
      recipients = phone_numbers.map((phone: string) => ({
        phone,
        params: shared,
      }))
    } else {
      return NextResponse.json(
        {
          error:
            t('broadcast.recipientsRequired'),
        },
        { status: 400 }
      )
    }

    if (!template_name) {
      return NextResponse.json(
        { error: t('broadcast.templateNameRequired') },
        { status: 400 }
      )
    }

    const { data: config, error: configError } = await supabase
      .from('whatsapp_config')
      .select('*')
      .eq('account_id', accountId)
      .single()

    if (configError || !config) {
      return NextResponse.json(
        {
          error:
            t('common.whatsappNotConfiguredSetup'),
        },
        { status: 400 }
      )
    }

    const accessToken = decrypt(config.access_token)

    // Ban-prevention health preflight: a paused / RED / rate-limited
    // number gets a 423 before any template work or Meta calls.
    const admin = supabaseAdmin()
    const gate = await refreshSendingHealth({
      db: admin,
      accountId,
      config,
      accessToken,
    })
    if (!gate.allowed) {
      return NextResponse.json(
        { error: gate.reason, code: SEND_PAUSED_CODE },
        { status: 423 }
      )
    }

    // Load the template row once so sendTemplateMessage can build
    // header + button components on each iteration. Loading inside
    // the loop would N+1 against Supabase for every recipient.
    // Guard against a malformed local row crashing every send in
    // the loop with the same opaque TypeError — fail loudly once.
    const resolvedTemplate = await resolveTemplateRow(
      supabase,
      accountId,
      template_name,
      template_language,
    )
    if (resolvedTemplate.malformed) {
      return NextResponse.json(
        {
          error:
            t('broadcast.templateMalformed'),
        },
        { status: 500 },
      )
    }
    const templateRow = resolvedTemplate.row

    // Consent map for this batch, keyed by the stored phone_normalized
    // (digits only). Unknown/missing contacts cannot be messaged: a
    // broadcast only goes to contacts explicitly opted in.
    const normalizedPhones = Array.from(
      new Set(
        recipients
          .map((r) => sanitizePhoneForMeta(r.phone))
          .filter((p) => isValidE164(p))
      )
    )
    const contactByPhone = new Map<
      string,
      {
        id: string
        opt_in_status?: string | null
        do_not_contact?: boolean | null
      }
    >()
    for (const phones of chunk(normalizedPhones, 100)) {
      const { data: contactRows, error: consentError } = await supabase
        .from('contacts')
        .select('id, phone_normalized, opt_in_status, do_not_contact')
        .eq('account_id', accountId)
        .in('phone_normalized', phones)
      if (consentError) {
        console.error(
          '[broadcast] consent lookup failed:',
          consentError.message
        )
        return NextResponse.json(
          { error: t('broadcast.consentLookupFailed') },
          { status: 500 }
        )
      }
      for (const row of (contactRows ?? []) as Array<{
        id: string
        phone_normalized: string
        opt_in_status?: string | null
        do_not_contact?: boolean | null
      }>) {
        contactByPhone.set(row.phone_normalized, row)
      }
    }

    const results: BroadcastResult[] = []
    let sentCount = 0
    let failedCount = 0
    let breaker = initBreaker()
    let paused = false
    let pauseReason: string | null = null
    let attempted = 0

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i]
      const sanitized = sanitizePhoneForMeta(recipient.phone)

      if (!isValidE164(sanitized)) {
        results.push({
          phone: recipient.phone,
          status: 'failed',
          error: t('broadcast.invalidPhoneFormat'),
        })
        failedCount++
        continue
      }

      const contact = contactByPhone.get(sanitized)
      if (!contact || !isContactOptedIn(contact)) {
        results.push({
          phone: recipient.phone,
          status: 'failed',
          error: CONSENT_REQUIRED_MESSAGE,
        })
        failedCount++
        continue
      }

      // Pace individual sends so a batch does not burst Meta's limits.
      if (attempted > 0) await sleep(SERVER_BROADCAST_SEND_DELAY_MS)
      attempted++

      // Retry with phone variants on "not in allowed list" so numbers
      // that differ only in a trunk-prefix 0 still reach recipients.
      const variants = phoneVariants(sanitized)
      let sentMessageId: string | null = null
      let lastError: string | null = null
      let pauseWorthy = false

      for (const variant of variants) {
        try {
          const result = await sendTemplateMessage({
            phoneNumberId: config.phone_number_id,
            accessToken,
            to: variant,
            accountId,
            templateName: template_name,
            language: resolvedTemplate.language,
            template: templateRow ?? undefined,
            messageParams: recipient.messageParams,
            params: recipient.params ?? [],
          })
          sentMessageId = result.messageId
          lastError = null
          break
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : t('common.unknownError')
          if (isRateLimitError(error)) pauseWorthy = true
          if (!isRecipientNotAllowedError(errorMessage)) {
            lastError = errorMessage
            break
          }
          lastError = errorMessage
          // retry with next variant
        }
      }

      if (sentMessageId) {
        results.push({
          phone: recipient.phone,
          status: 'sent',
          whatsapp_message_id: sentMessageId,
        })
        sentCount++
      } else {
        console.error(
          `Failed to send broadcast to ${recipient.phone}:`,
          lastError
        )
        results.push({
          phone: recipient.phone,
          status: 'failed',
          error: lastError || t('common.unknownError'),
        })
        failedCount++
      }

      // Circuit breaker: stop before Meta escalates a bad send run into
      // a ban; remaining recipients stay pending for Resume later.
      breaker = recordBreaker(breaker, {
        ok: Boolean(sentMessageId),
        pauseWorthy: !sentMessageId && pauseWorthy,
        error: sentMessageId ? undefined : (lastError ?? undefined),
      })
      if (breaker.tripped) {
        paused = true
        pauseReason = breaker.tripReason ?? FAILURE_STREAK_REASON
        await pauseSending(
          admin,
          accountId,
          !sentMessageId && pauseWorthy ? 'rate_limit' : 'failure_streak',
          pauseReason
        )
        for (let j = i + 1; j < recipients.length; j++) {
          results.push({
            phone: recipients[j].phone,
            status: 'failed',
            error: pauseReason,
            deferred: true,
          })
        }
        break
      }
    }

    return NextResponse.json({
      success: true,
      total: recipients.length,
      sent: sentCount,
      failed: failedCount,
      results,
      paused,
      pause_reason: pauseReason,
    })
  } catch (error) {
    // requireRole throws Unauthorized/Forbidden; toErrorResponse maps
    // those to 401/403 and collapses anything else to a generic 500.
    console.error('Error in WhatsApp broadcast POST:', error)
    return toErrorResponse(error)
  }
}
