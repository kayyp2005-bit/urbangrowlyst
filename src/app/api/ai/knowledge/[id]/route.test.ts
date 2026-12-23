import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  billing: null as Record<string, unknown> | null,
  updates: [] as Record<string, unknown>[],
  keyLoads: 0,
  ingest: vi.fn(),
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
        if (table === 'ai_knowledge_documents') {
          return {
            update: (patch: Record<string, unknown>) => {
              h.updates.push(patch)
              return {
                eq: () => ({
                  eq: () => ({
                    select: () => ({
                      maybeSingle: async () => ({
                        data: { id: 'doc-1' },
                        error: null,
                      }),
                    }),
                  }),
                }),
              }
            },
          }
        }
        throw new Error(`unexpected table: ${table}`)
      },
    },
  }),
  toErrorResponse: (err: unknown) => ({
    body: { error: err instanceof Error ? err.message : 'error' },
    status: 500,
  }),
}))

vi.mock('@/lib/ai/config', () => ({
  loadEmbeddingsKey: async () => {
    h.keyLoads += 1
    return { key: 'sk-embed', corrupt: false }
  },
}))

vi.mock('@/lib/ai/knowledge', () => ({ ingestDocument: h.ingest }))

import { PATCH } from './route'
import { __resetRateLimitForTests } from '@/lib/rate-limit'

function patch(body: Record<string, unknown>) {
  return PATCH(
    new Request('http://t/api/ai/knowledge/doc-1', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: 'doc-1' }) },
  ) as unknown as Promise<{ status: number; body: Record<string, unknown> }>
}

beforeEach(() => {
  __resetRateLimitForTests()
  h.billing = null
  h.updates = []
  h.keyLoads = 0
  h.ingest.mockReset()
  h.ingest.mockResolvedValue({ keywordOnly: false, embedError: null })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('PATCH /api/ai/knowledge/[id] suspension gate', () => {
  it('rejects a suspended workspace before updating or re-embedding', async () => {
    h.billing = { account_id: 'acc-1', status: 'suspended' }
    const res = await patch({ content: 'Updated policy text' })
    expect(res.status).toBe(403)
    expect(res.body).toMatchObject({ code: 'account_suspended' })
    expect(h.updates).toHaveLength(0)
    expect(h.keyLoads).toBe(0)
    expect(h.ingest).not.toHaveBeenCalled()
  })

  it('still updates and re-indexes content for an active workspace', async () => {
    const res = await patch({ content: 'Updated policy text' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ success: true })
    expect(h.updates).toHaveLength(1)
    expect(h.ingest).toHaveBeenCalledTimes(1)
  })
})
