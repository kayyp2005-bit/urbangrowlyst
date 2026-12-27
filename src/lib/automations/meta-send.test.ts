import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  templateRows: [] as unknown[],
  insertedMessage: null as Record<string, unknown> | null,
  contact: {
    id: 'ct-1',
    phone: '15551234567',
    wa_user_id: null as string | null,
    opt_in_status: 'opted_in',
    do_not_contact: false,
  },
  windowOpen: true,
  health: {} as Record<string, unknown>,
}))

vi.mock('@/lib/whatsapp/encryption', () => ({
  decrypt: (v: string) => v,
}))

vi.mock('./admin-client', () => ({
  supabaseAdmin: () => ({
    from(table: string) {
      const builder: Record<string, unknown> = {
        select: () => builder,
        eq: () => builder,
        gte: () => builder,
        limit: () => builder,
        update: () => builder,
        insert: (row: Record<string, unknown>) => {
          if (table === 'messages') state.insertedMessage = row
          return builder
        },
        maybeSingle: async () => {
          if (table === 'contacts') {
            return { data: state.contact, error: null }
          }
          if (table === 'conversations') return { data: { id: 'cv-1' }, error: null }
          if (table === 'messages') {
            return {
              data: state.windowOpen ? { id: 'customer-msg-1' } : null,
              error: null,
            }
          }
          return { data: null, error: null }
        },
        single: async () => {
          if (table === 'whatsapp_config') {
            return { data: { phone_number_id: 'pn-1', access_token: 'token', ...state.health }, error: null }
          }
          return { data: null, error: null }
        },
        then: (resolve: (r: { data: unknown; error: null }) => unknown) =>
          resolve({
            data: table === 'message_templates' ? state.templateRows : null,
            error: null,
          }),
      }
      return builder
    },
  }),
}))

import { engineSendTemplate, engineSendText } from './meta-send'
import {
  CONSENT_REQUIRED_MESSAGE,
  CONTACT_OPTED_OUT_MESSAGE,
} from '@/lib/whatsapp/consent'
import { WINDOW_CLOSED_MESSAGE } from '@/lib/whatsapp/send-window'
import { QUALITY_RED_REASON } from '@/lib/whatsapp/send-health'

type FetchResult = { ok: boolean; json: () => Promise<unknown> }

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<FetchResult>>(
  async () => ({
    ok: true,
    json: async () => ({ messages: [{ id: 'wamid.auto' }] }),
  }),
)

function sentTemplate(): Record<string, unknown> {
  expect(fetchMock).toHaveBeenCalledTimes(1)
  const init = fetchMock.mock.calls[0][1]
  return JSON.parse(String(init?.body)).template
}

const BASE_ROW = {
  id: 'tpl-1',
  user_id: 'u-1',
  name: 'order_update',
  category: 'Utility',
  language: 'en_US',
  body_text: 'Your order {{1}} ships on {{2}}',
  created_at: '2026-01-01T00:00:00Z',
}

const SEND_ARGS = {
  accountId: 'acct-1',
  userId: 'u-1',
  conversationId: 'cv-1',
  contactId: 'ct-1',
  templateName: 'order_update',
  language: 'en_US',
  params: ['A123', 'Friday'],
}

const BODY_COMPONENT = {
  type: 'body',
  parameters: [
    { type: 'text', text: 'A123' },
    { type: 'text', text: 'Friday' },
  ],
}

beforeEach(() => {
  state.templateRows = []
  state.insertedMessage = null
  state.contact = {
    id: 'ct-1',
    phone: '15551234567',
    wa_user_id: null,
    opt_in_status: 'opted_in',
    do_not_contact: false,
  }
  state.windowOpen = true
  state.health = {}
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('engineSendTemplate — header component', () => {
  it.each(['image', 'video', 'document'] as const)(
    'sends the stored %s header as a header parameter',
    async (headerType) => {
      state.templateRows = [
        {
          ...BASE_ROW,
          header_type: headerType,
          header_media_url: `https://cdn.example.com/header.${headerType}`,
        },
      ]

      await engineSendTemplate(SEND_ARGS)

      expect(sentTemplate()).toEqual({
        name: 'order_update',
        language: { code: 'en_US' },
        components: [
          {
            type: 'header',
            parameters: [
              {
                type: headerType,
                [headerType]: { link: `https://cdn.example.com/header.${headerType}` },
              },
            ],
          },
          BODY_COMPONENT,
        ],
      })
      expect(state.insertedMessage?.media_url).toBe(
        `https://cdn.example.com/header.${headerType}`,
      )
    },
  )

  it('fails before calling Meta when a text header variable has no value', async () => {
    state.templateRows = [
      { ...BASE_ROW, header_type: 'text', header_content: 'Hi {{1}}' },
    ]

    await expect(engineSendTemplate(SEND_ARGS)).rejects.toThrow(
      /Header text variable \{\{1\}\} requires a value/,
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends no header component for a static text header', async () => {
    state.templateRows = [
      { ...BASE_ROW, header_type: 'text', header_content: 'Order update' },
    ]

    await engineSendTemplate(SEND_ARGS)

    expect(sentTemplate().components).toEqual([BODY_COMPONENT])
  })
})

describe('engineSendTemplate — templates without a header keep their payload', () => {
  it('sends only the body component for a header-less template', async () => {
    state.templateRows = [BASE_ROW]

    await engineSendTemplate(SEND_ARGS)

    expect(sentTemplate()).toEqual({
      name: 'order_update',
      language: { code: 'en_US' },
      components: [BODY_COMPONENT],
    })
  })

  it('sends no components for a fully static template', async () => {
    state.templateRows = [{ ...BASE_ROW, body_text: 'Thanks for your order' }]

    await engineSendTemplate({ ...SEND_ARGS, params: [] })

    expect(sentTemplate()).toEqual({
      name: 'order_update',
      language: { code: 'en_US' },
    })
  })

  it('falls back to the body-only payload when the account has no local row', async () => {
    await engineSendTemplate(SEND_ARGS)

    expect(sentTemplate()).toEqual({
      name: 'order_update',
      language: { code: 'en_US' },
      components: [BODY_COMPONENT],
    })
  })
})

const SEND_TEXT_ARGS = {
  accountId: 'acct-1',
  userId: 'u-1',
  conversationId: 'cv-1',
  contactId: 'ct-1',
  text: 'hello there',
}

describe('automation send — ban-prevention gates', () => {
  it.each([
    ['opted_out', true],
    ['opted_in', true],
  ] as const)(
    'blocks a suppressed contact (status=%s, dnc=%s) before Meta for text and template',
    async (status, dnc) => {
      state.contact = {
        ...state.contact,
        opt_in_status: status,
        do_not_contact: dnc,
      }

      await expect(engineSendText(SEND_TEXT_ARGS)).rejects.toThrow(
        CONTACT_OPTED_OUT_MESSAGE
      )
      await expect(engineSendTemplate(SEND_ARGS)).rejects.toThrow(
        CONTACT_OPTED_OUT_MESSAGE
      )
      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it('blocks free-form automation text when the 24h window is closed', async () => {
    state.windowOpen = false

    await expect(engineSendText(SEND_TEXT_ARGS)).rejects.toThrow(
      WINDOW_CLOSED_MESSAGE
    )
    expect(fetchMock).not.toHaveBeenCalled()
    expect(state.insertedMessage).toBeNull()
  })

  it('allows free-form automation text inside the open window', async () => {
    state.windowOpen = true

    await engineSendText(SEND_TEXT_ARGS)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const init = fetchMock.mock.calls[0][1]
    expect(JSON.parse(String(init?.body))).toMatchObject({
      type: 'text',
      text: { body: 'hello there' },
    })
    expect(state.insertedMessage).toMatchObject({
      content_type: 'text',
      content_text: 'hello there',
    })
  })

  it('still allows an approved template when the 24h window is closed', async () => {
    state.windowOpen = false
    state.templateRows = [{ ...BASE_ROW, body_text: 'Thanks for your order' }]

    await engineSendTemplate({ ...SEND_ARGS, params: [] })

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('blocks a template to an unknown-consent contact when the 24h window is closed', async () => {
    state.contact = { ...state.contact, opt_in_status: 'unknown', do_not_contact: false }
    state.windowOpen = false

    await expect(engineSendTemplate(SEND_ARGS)).rejects.toThrow(CONSENT_REQUIRED_MESSAGE)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(state.insertedMessage).toBeNull()
  })

  it('allows a template to an unknown-consent contact while the 24h window is open', async () => {
    state.contact = { ...state.contact, opt_in_status: 'unknown', do_not_contact: false }
    state.windowOpen = true

    await engineSendTemplate(SEND_ARGS)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each([
    {
      label: 'an active timed pause',
      health: {
        sending_paused_at: new Date().toISOString(),
        sending_paused_until: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        sending_pause_reason: 'rate limited',
      },
      message: 'rate limited',
    },
    {
      label: 'RED quality',
      health: { health_state: 'connected', health_quality: 'RED' },
      message: QUALITY_RED_REASON,
    },
  ])('blocks automation text and template sends on $label before Meta', async ({ health, message }) => {
    state.health = health

    await expect(engineSendText(SEND_TEXT_ARGS)).rejects.toThrow(message)
    await expect(engineSendTemplate(SEND_ARGS)).rejects.toThrow(message)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(state.insertedMessage).toBeNull()
  })
})
