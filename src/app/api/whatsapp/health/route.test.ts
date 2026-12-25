import { beforeEach, describe, expect, it, vi } from 'vitest'

let storedConfig: Record<string, unknown> | null = null
const getPhoneNumberHealth = vi.fn()
const adminUpdates: Array<Record<string, unknown>> = []
const adminEqCalls: Array<[string, unknown]> = []

vi.mock('@/lib/auth/account', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth/account')>('@/lib/auth/account')
  return {
    ...actual,
    getCurrentAccount: vi.fn(async () => ({
      userId: 'user-1',
      accountId: 'acct-1',
      role: 'viewer',
      account: { id: 'acct-1', name: 'Acme' },
      supabase: {
        from: () => {
          const b: Record<string, unknown> = {}
          b.select = () => b
          b.eq = () => b
          b.maybeSingle = async () => ({ data: storedConfig, error: null })
          return b
        },
      },
    })),
  }
})

vi.mock('@/lib/whatsapp/encryption', () => ({ decrypt: (v: string) => `plain:${v}` }))
vi.mock('@/lib/whatsapp/meta-api', () => ({
  getPhoneNumberHealth: (args: unknown) => getPhoneNumberHealth(args),
}))
vi.mock('@/lib/flows/admin-client', () => ({
  supabaseAdmin: () => ({
    from: (table: string) => {
      if (table !== 'whatsapp_config') throw new Error(`unexpected table: ${table}`)
      return {
        update: (patch: Record<string, unknown>) => {
          adminUpdates.push(patch)
          return {
            eq: async (col: string, val: unknown) => {
              adminEqCalls.push([col, val])
              return { error: null }
            },
          }
        },
      }
    },
  }),
}))

import { GET } from './route'
import { QUALITY_RED_REASON } from '@/lib/whatsapp/send-health'

const CONNECTED = {
  phone_number_id: 'pn-1',
  access_token: 'enc',
  status: 'connected',
}

function activeRateLimitPause() {
  return {
    sending_paused_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    sending_paused_until: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
    sending_pause_code: 'rate_limit',
    sending_pause_reason: 'Meta rate limit',
  }
}

beforeEach(() => {
  storedConfig = null
  adminUpdates.length = 0
  adminEqCalls.length = 0
  getPhoneNumberHealth.mockReset()
})

describe('GET /api/whatsapp/health', () => {
  it('reports disconnected without calling Meta when no number is connected', async () => {
    const res = await GET()
    expect(await res.json()).toMatchObject({
      state: 'disconnected',
      quality: 'UNKNOWN',
      limit: null,
      sendingPaused: false,
    })
    expect(getPhoneNumberHealth).not.toHaveBeenCalled()
  })

  it('returns the quality rating, messaging limit, and persists the snapshot', async () => {
    storedConfig = { ...CONNECTED }
    getPhoneNumberHealth.mockResolvedValue({
      id: 'pn-1',
      display_phone_number: '+44 7700 900123',
      quality_rating: 'GREEN',
      whatsapp_business_manager_messaging_limit: 'TIER_2K',
    })
    const res = await GET()
    expect(getPhoneNumberHealth).toHaveBeenCalledWith({ phoneNumberId: 'pn-1', accessToken: 'plain:enc' })
    expect(res.headers.get('Cache-Control')).toBe('private, max-age=60')
    expect(await res.json()).toEqual({
      state: 'connected',
      displayPhoneNumber: '+44 7700 900123',
      quality: 'GREEN',
      limit: { kind: 'tier', perDay: 2000 },
      sendingPaused: false,
      sendingPauseReason: null,
    })
    expect(adminUpdates).toHaveLength(1)
    expect(adminUpdates[0]).toMatchObject({
      health_state: 'connected',
      health_quality: 'GREEN',
      health_checked_at: expect.any(String),
    })
    expect(adminUpdates[0].sending_pause_code).toBeUndefined()
    expect(adminEqCalls).toEqual([['account_id', 'acct-1']])
  })

  it('auto-pauses and persists quality_red when Meta reports RED', async () => {
    storedConfig = { ...CONNECTED }
    getPhoneNumberHealth.mockResolvedValue({
      id: 'pn-1',
      display_phone_number: '+44 7700 900123',
      quality_rating: 'RED',
      whatsapp_business_manager_messaging_limit: 'TIER_1K',
    })
    const res = await GET()
    expect(await res.json()).toMatchObject({
      state: 'connected',
      quality: 'RED',
      sendingPaused: true,
      sendingPauseReason: QUALITY_RED_REASON,
    })
    expect(adminUpdates).toHaveLength(1)
    expect(adminUpdates[0]).toMatchObject({
      health_state: 'connected',
      health_quality: 'RED',
      sending_pause_code: 'quality_red',
      sending_pause_reason: QUALITY_RED_REASON,
      sending_paused_at: expect.any(String),
      sending_paused_until: null,
    })
  })

  it('clears a quality_red pause when quality recovers', async () => {
    storedConfig = {
      ...CONNECTED,
      health_state: 'connected',
      health_quality: 'RED',
      sending_paused_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      sending_paused_until: null,
      sending_pause_code: 'quality_red',
      sending_pause_reason: QUALITY_RED_REASON,
    }
    getPhoneNumberHealth.mockResolvedValue({
      id: 'pn-1',
      display_phone_number: '+44 7700 900123',
      quality_rating: 'GREEN',
      whatsapp_business_manager_messaging_limit: 'TIER_1K',
    })
    const res = await GET()
    expect(await res.json()).toMatchObject({
      state: 'connected',
      quality: 'GREEN',
      sendingPaused: false,
      sendingPauseReason: null,
    })
    expect(adminUpdates[0]).toMatchObject({
      health_quality: 'GREEN',
      sending_paused_at: null,
      sending_paused_until: null,
      sending_pause_code: null,
      sending_pause_reason: null,
    })
  })

  it('does not clear an active rate-limit pause on a healthy quality lookup', async () => {
    storedConfig = { ...CONNECTED, ...activeRateLimitPause() }
    getPhoneNumberHealth.mockResolvedValue({
      id: 'pn-1',
      display_phone_number: '+44 7700 900123',
      quality_rating: 'GREEN',
      whatsapp_business_manager_messaging_limit: 'TIER_1K',
    })
    const res = await GET()
    expect(await res.json()).toMatchObject({
      state: 'connected',
      quality: 'GREEN',
      sendingPaused: true,
      sendingPauseReason: 'Meta rate limit',
    })
    expect(adminUpdates[0].sending_pause_code).toBeUndefined()
    expect(adminUpdates[0].sending_paused_at).toBeUndefined()
    expect(adminUpdates[0].sending_paused_until).toBeUndefined()
  })

  it('degrades to unavailable when Meta rejects the lookup', async () => {
    storedConfig = { ...CONNECTED }
    getPhoneNumberHealth.mockRejectedValue(new Error('expired token'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ state: 'unavailable' })
    expect(adminUpdates).toHaveLength(0)
  })

  it('reports a persisted pause while the live lookup is unavailable', async () => {
    storedConfig = { ...CONNECTED, ...activeRateLimitPause() }
    getPhoneNumberHealth.mockRejectedValue(new Error('expired token'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      state: 'unavailable',
      sendingPaused: true,
      sendingPauseReason: 'Meta rate limit',
    })
  })
})
