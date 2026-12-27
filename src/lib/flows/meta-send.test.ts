import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => {
  const state = {
    windowOpen: true,
    contact: {
      id: 'ct-1',
      phone: '+15551234567',
      wa_user_id: null as string | null,
      opt_in_status: 'opted_in',
      do_not_contact: false,
    },
    inserted: [] as Record<string, unknown>[],
    conversationUpdates: [] as Record<string, unknown>[],
    health: {} as Record<string, unknown>,
  };

  const db = {
    from(table: string) {
      let windowLookup = false;
      const builder: Record<string, unknown> = {
        select: () => builder,
        eq: (col: string, val: unknown) => {
          if (
            table === 'messages' &&
            col === 'sender_type' &&
            val === 'customer'
          ) {
            windowLookup = true;
          }
          return builder;
        },
        gte: () => builder,
        limit: () => builder,
        insert: (row: Record<string, unknown>) => {
          if (table === 'messages') state.inserted.push(row);
          return builder;
        },
        update: (row: Record<string, unknown>) => {
          if (table === 'conversations') state.conversationUpdates.push(row);
          return builder;
        },
        maybeSingle: async () => {
          if (table === 'contacts') return { data: state.contact, error: null };
          if (table === 'conversations') {
            return { data: { id: 'cv-1' }, error: null };
          }
          if (table === 'messages' && windowLookup) {
            return {
              data: state.windowOpen ? { id: 'customer-msg-1' } : null,
              error: null,
            };
          }
          return { data: null, error: null };
        },
        single: async () => {
          if (table === 'whatsapp_config') {
            return {
              data: {
                phone_number_id: 'pn-1',
                access_token: 'token',
                ...h.state.health,
              },
              error: null,
            };
          }
          return { data: null, error: null };
        },
        then: (resolve: (r: { data: unknown[]; error: null }) => unknown) =>
          resolve({ data: [], error: null }),
      };
      return builder;
    },
  };

  return { state, db };
});

vi.mock('./admin-client', () => ({ supabaseAdmin: () => h.db }));
vi.mock('@/lib/whatsapp/encryption', () => ({ decrypt: (v: string) => v }));
vi.mock('@/lib/agency/guard', () => ({
  assertAccountCanSend: vi.fn(async () => {}),
}));
vi.mock('@/lib/whatsapp/meta-api', () => ({
  sendTextMessage: vi.fn(async () => ({ messageId: 'wamid.flow-text' })),
  sendMediaMessage: vi.fn(async () => ({ messageId: 'wamid.flow-media' })),
  sendInteractiveButtons: vi.fn(async () => ({ messageId: 'wamid.flow-btn' })),
  sendInteractiveList: vi.fn(async () => ({ messageId: 'wamid.flow-list' })),
  getPhoneNumberHealth: vi.fn(),
}));

import { engineSendMedia, engineSendText } from './meta-send';
import { sendMediaMessage, sendTextMessage } from '@/lib/whatsapp/meta-api';
import { CONTACT_OPTED_OUT_MESSAGE } from '@/lib/whatsapp/consent';
import { WINDOW_CLOSED_MESSAGE } from '@/lib/whatsapp/send-window';
import { QUALITY_RED_REASON } from '@/lib/whatsapp/send-health';

const TEXT_ARGS = {
  accountId: 'acct-1',
  userId: 'u-1',
  conversationId: 'cv-1',
  contactId: 'ct-1',
  text: 'hello from flow',
};

beforeEach(() => {
  h.state.windowOpen = true;
  h.state.contact = {
    id: 'ct-1',
    phone: '+15551234567',
    wa_user_id: null,
    opt_in_status: 'opted_in',
    do_not_contact: false,
  };
  h.state.inserted = [];
  h.state.conversationUpdates = [];
  h.state.health = {};
});

describe('flows meta-send — ban-prevention gates', () => {
  it.each([
    { opt_in_status: 'opted_out', do_not_contact: true },
    { opt_in_status: 'opted_in', do_not_contact: true },
  ])(
    'rejects a suppressed contact (%o) before Meta',
    async (consent) => {
      h.state.contact = { ...h.state.contact, ...consent };

      await expect(engineSendText(TEXT_ARGS)).rejects.toThrow(
        CONTACT_OPTED_OUT_MESSAGE
      );
      expect(vi.mocked(sendTextMessage)).not.toHaveBeenCalled();
      expect(h.state.inserted).toHaveLength(0);
    }
  );

  it('rejects free-form text when the 24h window is closed', async () => {
    h.state.windowOpen = false;

    await expect(engineSendText(TEXT_ARGS)).rejects.toThrow(
      WINDOW_CLOSED_MESSAGE
    );
    expect(vi.mocked(sendTextMessage)).not.toHaveBeenCalled();
    expect(h.state.inserted).toHaveLength(0);
  });

  it('rejects media when the 24h window is closed', async () => {
    h.state.windowOpen = false;

    await expect(
      engineSendMedia({
        accountId: 'acct-1',
        userId: 'u-1',
        conversationId: 'cv-1',
        contactId: 'ct-1',
        kind: 'image',
        link: 'https://cdn.example.com/a.jpg',
      })
    ).rejects.toThrow(WINDOW_CLOSED_MESSAGE);
    expect(vi.mocked(sendMediaMessage)).not.toHaveBeenCalled();
  });

  it('rejects flow sends while the stored pause is active, before Meta or DB writes', async () => {
    h.state.health = {
      sending_paused_at: new Date().toISOString(),
      sending_paused_until: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      sending_pause_reason: 'rate limited',
    };

    await expect(engineSendText(TEXT_ARGS)).rejects.toThrow('rate limited');
    expect(vi.mocked(sendTextMessage)).not.toHaveBeenCalled();
    expect(h.state.inserted).toHaveLength(0);
  });

  it('rejects flow sends on RED quality', async () => {
    h.state.health = { health_state: 'connected', health_quality: 'RED' };

    await expect(engineSendText(TEXT_ARGS)).rejects.toThrow(QUALITY_RED_REASON);
    expect(vi.mocked(sendTextMessage)).not.toHaveBeenCalled();
    expect(h.state.inserted).toHaveLength(0);
  });

  it('sends text and persists the bot row inside an open window', async () => {
    const result = await engineSendText(TEXT_ARGS);

    expect(result).toEqual({ whatsapp_message_id: 'wamid.flow-text' });
    expect(vi.mocked(sendTextMessage)).toHaveBeenCalledWith(
      expect.objectContaining({ to: '15551234567', text: 'hello from flow' })
    );
    expect(h.state.inserted).toHaveLength(1);
    expect(h.state.inserted[0]).toMatchObject({
      conversation_id: 'cv-1',
      sender_type: 'bot',
      content_type: 'text',
      content_text: 'hello from flow',
      message_id: 'wamid.flow-text',
    });
  });
});
