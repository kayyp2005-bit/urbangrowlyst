import { beforeEach, describe, expect, it, vi } from 'vitest'

// POST /api/automations inserts the automation row first and then its steps
// through the service-role client. When the step insert fails, the parent
// row must be removed so a failed create cannot leave an orphaned (possibly
// active) automation behind.

interface AdminCall {
  table: string
  op: string
  filters: [string, unknown][]
  payload?: unknown
}

const h = vi.hoisted(() => ({
  state: {
    insertStepsError: null as string | null,
    adminCalls: [] as AdminCall[],
    insertedAutomationId: 'auto-new',
  },
}))

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status ?? 200,
    }),
  },
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'user-1' } },
        error: null,
      }),
    },
    from: (table: string) => {
      if (table !== 'profiles') throw new Error(`unexpected table ${table}`)
      const chain = {
        select: () => chain,
        eq: () => chain,
        single: async () => ({ data: { account_id: 'acct-1' }, error: null }),
      }
      return chain
    },
  }),
}))

vi.mock('@/lib/auth/account', () => ({
  requireRole: async () => ({
    accountId: 'acct-1',
    userId: 'user-1',
    role: 'owner',
  }),
  toErrorResponse: (err: unknown) => ({
    body: { error: err instanceof Error ? err.message : 'error' },
    status: 403,
  }),
}))

vi.mock('@/lib/automations/steps-tree', () => ({
  insertSteps: async () => h.state.insertStepsError,
}))

vi.mock('@/lib/automations/admin-client', () => ({
  supabaseAdmin: () => ({
    from: (table: string) => adminTable(table),
  }),
}))

function adminTable(table: string) {
  if (table !== 'automations') throw new Error(`unexpected table ${table}`)
  const filters: [string, unknown][] = []
  const deleteChain = {
    eq(col: string, val: unknown) {
      filters.push([col, val])
      return deleteChain
    },
    then(resolve: (v: unknown) => unknown) {
      h.state.adminCalls.push({ table, op: 'delete', filters: [...filters] })
      return Promise.resolve({ data: null, error: null }).then(resolve)
    },
  }
  return {
    insert: (row: Record<string, unknown>) => {
      h.state.adminCalls.push({ table, op: 'insert', filters: [], payload: row })
      return {
        select: () => ({
          single: async () => ({
            data: { ...row, id: h.state.insertedAutomationId },
            error: null,
          }),
        }),
      }
    },
    delete: () => deleteChain,
  }
}

import { POST } from './route'

function post(body: Record<string, unknown>) {
  return POST(
    new Request('http://localhost/api/automations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

const validBody = {
  name: 'Welcome',
  trigger_type: 'keyword_match',
  trigger_config: { keywords: ['hi'] },
  is_active: false,
  steps: [{ step_type: 'send_message', step_config: { text: 'Hello' } }],
}

beforeEach(() => {
  h.state.insertStepsError = null
  h.state.adminCalls = []
  h.state.insertedAutomationId = 'auto-new'
})

describe('POST /api/automations', () => {
  it('saves the automation and its steps without deleting anything', async () => {
    const res = await post(validBody)

    expect(res.status).toBe(201)
    expect(h.state.adminCalls.map((c) => c.op)).toEqual(['insert'])
  })

  it('rolls back the automation row when saving its steps fails', async () => {
    h.state.insertStepsError = 'steps insert failed'

    const res = await post(validBody)

    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: 'steps insert failed' })
    const deletes = h.state.adminCalls.filter((c) => c.op === 'delete')
    expect(deletes).toEqual([
      {
        table: 'automations',
        op: 'delete',
        filters: [
          ['id', 'auto-new'],
          ['account_id', 'acct-1'],
        ],
      },
    ])
  })
})
