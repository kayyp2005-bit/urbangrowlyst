import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Write = {
  kind: 'insert' | 'update'
  row: Record<string, unknown>
  filters: [string, string, unknown][]
}

const writes: Write[] = []
let existingTemplate: Record<string, unknown> | null = null
let templateWriteError: string | null = null

function makeSupabaseMock() {
  function builder(table: string) {
    let write: Write | null = null
    const result = () => {
      switch (table) {
        case 'profiles':
          return { data: { account_id: 'acct-1', account_role: 'admin' }, error: null }
        case 'accounts':
          return { data: { id: 'acct-1', name: 'Acme' }, error: null }
        case 'whatsapp_config':
          return { data: { waba_id: 'waba-1', access_token: 'enc' }, error: null }
        case 'message_templates':
          if (write && templateWriteError) {
            return { data: null, error: { message: templateWriteError } }
          }
          return write
            ? { data: { id: 'tpl-1', ...write.row }, error: null }
            : { data: existingTemplate, error: null }
        default:
          return { data: null, error: null }
      }
    }
    const b: Record<string, unknown> = {}
    b.select = vi.fn(() => b)
    for (const op of ['eq', 'is']) {
      b[op] = vi.fn((column: string, value: unknown) => {
        write?.filters.push([op, column, value])
        return b
      })
    }
    for (const kind of ['insert', 'update'] as const) {
      b[kind] = vi.fn((row: Record<string, unknown>) => {
        write = { kind, row, filters: [] }
        writes.push(write)
        return b
      })
    }
    b.single = vi.fn(async () => result())
    b.maybeSingle = vi.fn(async () => result())
    return b
  }

  return {
    auth: {
      getUser: vi.fn(async () => ({ data: { user: { id: 'user-1' } }, error: null })),
    },
    from: vi.fn((table: string) => builder(table)),
  }
}

let supabaseMock = makeSupabaseMock()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => supabaseMock),
}))

const submitMessageTemplate = vi.fn()
const deleteMessageTemplate = vi.fn()

vi.mock('@/lib/whatsapp/meta-api', () => ({
  submitMessageTemplate: (...args: unknown[]) => submitMessageTemplate(...args),
  deleteMessageTemplate: (...args: unknown[]) => deleteMessageTemplate(...args),
}))

vi.mock('@/lib/whatsapp/encryption', () => ({
  decrypt: vi.fn(() => 'token'),
}))

import { POST } from './route'
import { __resetRateLimitForTests } from '@/lib/rate-limit'

function submit() {
  return POST(
    new Request('http://localhost/api/whatsapp/templates/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'order_update',
        category: 'Utility',
        language: 'en_US',
        body_text: 'Your order shipped.',
      }),
    }),
  )
}

beforeEach(() => {
  __resetRateLimitForTests()
  writes.length = 0
  existingTemplate = null
  templateWriteError = null
  submitMessageTemplate.mockReset()
  deleteMessageTemplate.mockReset()
  supabaseMock = makeSupabaseMock()
  vi.stubEnv('WHATSAPP_TEMPLATES_DRY_RUN', 'true')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('POST /api/whatsapp/templates/submit', () => {
  it('inserts a new template with the caller as author', async () => {
    const res = await submit()

    expect(res.status).toBe(200)
    expect(writes).toHaveLength(1)
    expect(writes[0].kind).toBe('insert')
    expect(writes[0].row).toMatchObject({
      account_id: 'acct-1',
      user_id: 'user-1',
      name: 'order_update',
      language: 'en_US',
    })
  })

  it('refuses to create a template whose name and language already exist linked to Meta', async () => {
    vi.stubEnv('WHATSAPP_TEMPLATES_DRY_RUN', 'false')
    existingTemplate = { id: 'tpl-teammate', status: 'APPROVED', meta_template_id: 'meta-9' }

    const res = await submit()

    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.error).toContain('order_update')
    expect(submitMessageTemplate).not.toHaveBeenCalled()
    expect(writes).toHaveLength(0)
  })

  it('refuses a create over a non-draft row even without a Meta id', async () => {
    existingTemplate = { id: 'tpl-2', status: 'PENDING', meta_template_id: null }

    const res = await submit()

    expect(res.status).toBe(409)
    expect(writes).toHaveLength(0)
  })

  it('re-submits an unsubmitted draft in place without rewriting its author', async () => {
    existingTemplate = { id: 'tpl-draft', status: 'DRAFT', meta_template_id: null }

    const res = await submit()

    expect(res.status).toBe(200)
    expect(writes).toHaveLength(1)
    expect(writes[0].kind).toBe('update')
    expect(writes[0].row).not.toHaveProperty('user_id')
    expect(writes[0].row).toMatchObject({ status: 'PENDING' })
    expect(writes[0].filters).toEqual(
      expect.arrayContaining([
        ['eq', 'id', 'tpl-draft'],
        ['eq', 'account_id', 'acct-1'],
        ['is', 'meta_template_id', null],
      ]),
    )
  })

  it('records a Meta rejection on the existing draft only while it is still unlinked', async () => {
    vi.stubEnv('WHATSAPP_TEMPLATES_DRY_RUN', 'false')
    existingTemplate = { id: 'tpl-draft', status: 'DRAFT', meta_template_id: null }
    submitMessageTemplate.mockRejectedValue(new Error('Meta said no'))

    const res = await submit()

    expect(res.status).toBe(502)
    expect(writes).toHaveLength(1)
    expect(writes[0].kind).toBe('update')
    expect(writes[0].row).toMatchObject({
      status: 'DRAFT',
      meta_template_id: null,
      submission_error: 'Meta said no',
    })
    expect(writes[0].row).not.toHaveProperty('user_id')
    expect(writes[0].filters).toContainEqual(['is', 'meta_template_id', null])
  })

  it('records a Meta rejection of a brand-new template as an inserted draft', async () => {
    vi.stubEnv('WHATSAPP_TEMPLATES_DRY_RUN', 'false')
    submitMessageTemplate.mockRejectedValue(new Error('Meta said no'))

    const res = await submit()

    expect(res.status).toBe(502)
    expect(writes).toHaveLength(1)
    expect(writes[0].kind).toBe('insert')
    expect(writes[0].row).toMatchObject({ status: 'DRAFT', user_id: 'user-1' })
  })

  it('rolls back the Meta submission when the local save fails after Meta accepted', async () => {
    vi.stubEnv('WHATSAPP_TEMPLATES_DRY_RUN', 'false')
    submitMessageTemplate.mockResolvedValue({ id: 'meta-1', status: 'PENDING' })
    deleteMessageTemplate.mockResolvedValue(undefined)
    templateWriteError = 'db down'

    const res = await submit()

    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.error).toContain('rolled back')
    expect(body).not.toHaveProperty('meta_template_id')
    expect(deleteMessageTemplate).toHaveBeenCalledWith({
      wabaId: 'waba-1',
      accessToken: 'token',
      name: 'order_update',
      metaTemplateId: 'meta-1',
    })
    // Initial save + one retry before compensating on Meta.
    expect(writes).toHaveLength(2)
  })

  it('keeps the recovery meta_template_id when the Meta rollback also fails', async () => {
    vi.stubEnv('WHATSAPP_TEMPLATES_DRY_RUN', 'false')
    submitMessageTemplate.mockResolvedValue({ id: 'meta-1', status: 'PENDING' })
    deleteMessageTemplate.mockRejectedValue(new Error('rollback failed'))
    templateWriteError = 'db down'
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const res = await submit()
      expect(res.status).toBe(500)
      const body = await res.json()
      expect(body.meta_template_id).toBe('meta-1')
    } finally {
      error.mockRestore()
    }
  })
})
