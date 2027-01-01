import { NextResponse } from 'next/server'
import { getCurrentAccount, toErrorResponse } from '@/lib/auth/account'
import { supabaseAdmin } from '@/lib/flows/admin-client'
import { decrypt } from '@/lib/whatsapp/encryption'
import { getPhoneNumberHealth } from '@/lib/whatsapp/meta-api'
import {
  parseMessagingLimit,
  parseQualityRating,
  type PhoneHealth,
} from '@/lib/whatsapp/phone-health'
import {
  deriveHealthPauseUpdate,
  evaluateSendingHealth,
  type SendingHealthSnapshot,
} from '@/lib/whatsapp/send-health'
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from '@/lib/rate-limit'

const CACHE_HEADERS = { 'Cache-Control': 'private, max-age=60' }

function reply(body: PhoneHealth) {
  return NextResponse.json(body, { headers: CACHE_HEADERS })
}

const EMPTY: Omit<PhoneHealth, 'state'> = {
  displayPhoneNumber: null,
  quality: 'UNKNOWN',
  limit: null,
}

/** Stored pause state to report when no live lookup is available. */
function storedPauseFields(
  config: Record<string, unknown>,
  now: Date
): { sendingPaused?: true; sendingPauseReason?: string } {
  const gate = evaluateSendingHealth(config as SendingHealthSnapshot, now)
  if (gate.allowed) return {}
  return { sendingPaused: true, sendingPauseReason: gate.reason }
}

export async function GET() {
  try {
    const { supabase, accountId, userId } = await getCurrentAccount()

    const limit = await checkRateLimit(`whatsapp-health:${userId}`, RATE_LIMITS.whatsappHealth)
    if (!limit.success) return rateLimitResponse(limit)

    const { data: config } = await supabase
      .from('whatsapp_config')
      .select(
        'phone_number_id, access_token, status, health_state, health_quality, health_checked_at, sending_paused_at, sending_paused_until, sending_pause_code, sending_pause_reason'
      )
      .eq('account_id', accountId)
      .maybeSingle()

    if (!config || config.status !== 'connected' || !config.phone_number_id) {
      return reply({
        state: 'disconnected',
        ...EMPTY,
        sendingPaused: false,
        sendingPauseReason: null,
        ...(config ? storedPauseFields(config, new Date()) : {}),
      })
    }

    try {
      const info = await getPhoneNumberHealth({
        phoneNumberId: config.phone_number_id,
        accessToken: decrypt(config.access_token),
      })
      const now = new Date()
      const quality = parseQualityRating(info.quality_rating)
      const messagingLimit = parseMessagingLimit(
        info.whatsapp_business_manager_messaging_limit
      )

      // Persist the live snapshot + any pause/recovery transition so the
      // send paths' preflight sees it without another Meta round-trip.
      const pauseUpdate = deriveHealthPauseUpdate({
        healthState: 'connected',
        quality,
        currentPauseCode: (config.sending_pause_code as string | null) ?? null,
        currentPauseUntil:
          (config.sending_paused_until as string | null) ?? null,
        now,
      })
      const snapshotPatch: Record<string, unknown> = {
        health_state: 'connected',
        health_quality: quality,
        health_checked_at: now.toISOString(),
        ...(pauseUpdate ?? {}),
      }
      try {
        const { error } = await supabaseAdmin()
          .from('whatsapp_config')
          .update(snapshotPatch)
          .eq('account_id', accountId)
        if (error) {
          console.error(
            '[whatsapp/health] failed to persist health snapshot:',
            error.message
          )
        }
      } catch (err) {
        console.error(
          '[whatsapp/health] failed to persist health snapshot:',
          err instanceof Error ? err.message : err
        )
      }

      const effective: SendingHealthSnapshot = {
        health_state: 'connected',
        health_quality: quality,
        health_checked_at: now.toISOString(),
        sending_paused_at:
          (config.sending_paused_at as string | null) ?? null,
        sending_paused_until:
          (config.sending_paused_until as string | null) ?? null,
        sending_pause_code:
          (config.sending_pause_code as string | null) ?? null,
        sending_pause_reason:
          (config.sending_pause_reason as string | null) ?? null,
        ...(pauseUpdate ?? {}),
      }
      const gate = evaluateSendingHealth(effective, now)

      return reply({
        state: 'connected',
        displayPhoneNumber: info.display_phone_number ?? null,
        quality,
        limit: messagingLimit,
        sendingPaused: !gate.allowed,
        sendingPauseReason: gate.allowed ? null : gate.reason,
      })
    } catch (err) {
      console.error('[whatsapp/health] lookup failed:', err instanceof Error ? err.message : err)
      return reply({
        state: 'unavailable',
        ...EMPTY,
        ...storedPauseFields(config, new Date()),
      })
    }
  } catch (err) {
    return toErrorResponse(err)
  }
}
