import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  stored: null as Record<string, unknown> | null,
  billing: null as Record<string, unknown> | null,
  validateCalls: [] as { provider: string; apiKey: string; baseUrl: string | null }[],
  validatedModels: [] as string[],
  embedCalls: [] as string[][],
  updates: [] as Record<string, unknown>[],
}))

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status ?? 200,
    }),
  },
}))

vi.mock('@/lib/auth/account', () => ({
  getCurrentAccount: async () => {
    throw new Error('not used')
  },
  requireRole: async () => ({
    accountId: 'acc-1',
    userId: 'user-1',
    role: 'admin',
    supabase: {
      from: (table: string) => {
        if (table === 'account_billing') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: h.billing, error: null }),
              }),
            }),
          }
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: h.stored, error: null }),
            }),
          }),
          update: (patch: Record<string, unknown>) => ({
            eq: async () => {
              h.updates.push(patch)
              return { error: null }
            },
          }),
        }
      },
    },
  }),
  toErrorResponse: (err: unknown) => ({
    body: { error: err instanceof Error ? err.message : 'error' },
    status: 403,
  }),
}))

vi.mock('@/lib/whatsapp/encryption', () => ({
  decrypt: (value: string) => `plain:${value}`,
  encrypt: (value: string) => `enc:${value}`,
}))

vi.mock('@/lib/ai/validate', () => ({
  validateAiCredentials: async (cfg: {
    provider: string
    model: string
    apiKey: string
    baseUrl: string | null
  }) => {
    h.validateCalls.push({ provider: cfg.provider, apiKey: cfg.apiKey, baseUrl: cfg.baseUrl })
    h.validatedModels.push(cfg.model)
  },
}))

vi.mock('@/lib/ai/embeddings', () => ({
  embedTexts: async (_key: string, inputs: string[]) => {
    h.embedCalls.push(inputs)
    return []
  },
}))

import { POST } from './route'
import { __resetRateLimitForTests } from '@/lib/rate-limit'

function post(body: Record<string, unknown>) {
  return POST(
    new Request('http://t/api/ai/config', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  ) as unknown as Promise<{ status: number; body: Record<string, unknown> }>
}

beforeEach(() => {
  __resetRateLimitForTests()
  h.validateCalls = []
  h.validatedModels = []
  h.embedCalls = []
  h.updates = []
  h.billing = null
  h.stored = {
    id: 'cfg-1',
    provider: 'openai_compatible',
    model: 'm',
    base_url: 'https://8.8.8.8/v1',
    api_key: 'enc-key',
  }
})

describe('POST /api/ai/config stored key reuse', () => {
  it('keeps the stored key when only non-credential fields change', async () => {
    const res = await post({
      provider: 'openai_compatible',
      model: 'm',
      base_url: 'https://8.8.8.8/v1',
      system_prompt: 'Be brief',
    })
    expect(res.status).toBe(200)
    expect(h.validateCalls).toHaveLength(0)
    expect(h.updates).toHaveLength(1)
    expect(h.updates[0]).not.toHaveProperty('api_key')
  })

  it('reuses the stored key when the model changes on the same endpoint', async () => {
    const res = await post({ provider: 'openai_compatible', model: 'm2', base_url: 'https://8.8.8.8/v1/' })
    expect(res.status).toBe(200)
    expect(h.validateCalls).toEqual([
      { provider: 'openai_compatible', apiKey: 'plain:enc-key', baseUrl: 'https://8.8.8.8/v1/' },
    ])
  })

  it('refuses to move the stored key to a new base URL', async () => {
    const res = await post({ provider: 'openai_compatible', model: 'm', base_url: 'https://1.1.1.1/v1' })
    expect(res.status).toBe(400)
    expect(h.validateCalls).toHaveLength(0)
    expect(h.updates).toHaveLength(0)
  })

  it('refuses to move the stored key to a new provider', async () => {
    const res = await post({ provider: 'anthropic', model: 'claude' })
    expect(res.status).toBe(400)
    expect(h.validateCalls).toHaveLength(0)
    expect(h.updates).toHaveLength(0)
  })

  it('saves a new base URL together with a freshly entered key', async () => {
    const res = await post({
      provider: 'openai_compatible',
      model: 'm',
      base_url: 'https://1.1.1.1/v1',
      api_key: 'new-key',
    })
    expect(res.status).toBe(200)
    expect(h.validateCalls).toEqual([
      { provider: 'openai_compatible', apiKey: 'new-key', baseUrl: 'https://1.1.1.1/v1' },
    ])
    expect(h.updates[0]).toMatchObject({ base_url: 'https://1.1.1.1/v1', api_key: 'enc:new-key' })
  })
})

describe('POST /api/ai/config suspension gate', () => {
  it('rejects a suspended workspace before chat or embeddings provider validation', async () => {
    h.billing = { account_id: 'acc-1', status: 'suspended' }
    const res = await post({
      provider: 'openai_compatible',
      model: 'new-model',
      base_url: 'https://8.8.8.8/v1',
      embeddings_api_key: 'sk-new-embed',
    })
    expect(res.status).toBe(403)
    expect(res.body).toMatchObject({ code: 'account_suspended' })
    expect(h.validateCalls).toHaveLength(0)
    expect(h.embedCalls).toHaveLength(0)
    expect(h.updates).toHaveLength(0)
  })

  it('rejects past-grace workspaces even while stored status is active', async () => {
    h.billing = {
      account_id: 'acc-1',
      status: 'active',
      period_end: '2020-01-01T00:00:00.000Z',
      grace_days: 3,
    }
    const res = await post({
      provider: 'openai_compatible',
      model: 'new-model',
      base_url: 'https://8.8.8.8/v1',
    })
    expect(res.status).toBe(403)
    expect(res.body).toMatchObject({ code: 'account_suspended' })
    expect(h.validateCalls).toHaveLength(0)
    expect(h.updates).toHaveLength(0)
  })
})

describe('POST /api/ai/config fallback model', () => {
  it('validates both models and saves the fallback', async () => {
    const res = await post({
      provider: 'openai_compatible',
      model: 'primary',
      fallback_model: 'backup',
      base_url: 'https://8.8.8.8/v1',
    })
    expect(res.status).toBe(200)
    expect(h.validatedModels).toEqual(['primary', 'backup'])
    expect(h.updates).toHaveLength(1)
    expect(h.updates[0]).toMatchObject({ fallback_model: 'backup' })
  })

  it('rejects a fallback model identical to the primary', async () => {
    const res = await post({
      provider: 'openai_compatible',
      model: 'same-model',
      fallback_model: 'same-model',
      base_url: 'https://8.8.8.8/v1',
    })
    expect(res.status).toBe(400)
    expect(h.validateCalls).toHaveLength(0)
    expect(h.updates).toHaveLength(0)
  })

  it('does not clear the stored fallback on a partial save', async () => {
    h.stored = { ...h.stored, fallback_model: 'stored-backup' }
    const res = await post({
      provider: 'openai_compatible',
      model: 'm',
      base_url: 'https://8.8.8.8/v1',
      system_prompt: 'Be brief',
    })
    expect(res.status).toBe(200)
    expect(h.updates).toHaveLength(1)
    expect(h.updates[0]).not.toHaveProperty('fallback_model')
  })
})
