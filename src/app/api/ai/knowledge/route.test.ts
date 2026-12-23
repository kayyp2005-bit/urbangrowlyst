import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  billing: null as Record<string, unknown> | null,
  inserts: [] as Record<string, unknown>[],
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
            insert: (row: Record<string, unknown>) => {
              h.inserts.push(row)
              return {
                select: () => ({
                  single: async () => ({ data: { id: 'doc-1' }, error: null }),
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
  loadEmbeddingsKey: async () => ({ key: 'sk-embed', corrupt: false }),
}))

vi.mock('@/lib/ai/knowledge', () => ({ ingestDocument: h.ingest }))

import { POST } from './route'
import { __resetRateLimitForTests } from '@/lib/rate-limit'

function post(body: Record<string, unknown>) {
  return POST(
    new Request('http://t/api/ai/knowledge', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  ) as unknown as Promise<{ status: number; body: Record<string, unknown> }>
}

beforeEach(() => {
  __resetRateLimitForTests()
  h.billing = null
  h.inserts = []
  h.ingest.mockReset()
  h.ingest.mockResolvedValue({ keywordOnly: false, embedError: null })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('POST /api/ai/knowledge suspension gate', () => {
  it('rejects a suspended workspace before saving or embedding', async () => {
    h.billing = { account_id: 'acc-1', status: 'suspended' }
    const res = await post({
      title: 'Return policy',
      content: 'Returns accepted within 7 days.',
    })
    expect(res.status).toBe(403)
    expect(res.body).toMatchObject({ code: 'account_suspended' })
    expect(h.inserts).toHaveLength(0)
    expect(h.ingest).not.toHaveBeenCalled()
  })

  it('still creates and indexes a document for an active workspace', async () => {
    const res = await post({
      title: 'Return policy',
      content: 'Returns accepted within 7 days.',
    })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ success: true, id: 'doc-1' })
    expect(h.inserts).toHaveLength(1)
    expect(h.ingest).toHaveBeenCalledTimes(1)
  })
})
