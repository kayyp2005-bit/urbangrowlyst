import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => {
  const state = {
    config: null as Record<string, unknown> | null,
    contacts: [] as Array<Record<string, unknown>>,
    healthWrites: [] as Array<Record<string, unknown>>,
  };

  const supabase = {
    from(table: string) {
      if (table === 'whatsapp_config') {
        const b: Record<string, unknown> = {
          select: () => b,
          eq: () => b,
          single: async () => ({
            data: state.config,
            error: state.config ? null : { message: 'not configured' },
          }),
        };
        return b;
      }
      if (table === 'contacts') {
        const b: Record<string, unknown> = {
          select: () => b,
          eq: () => b,
          in: (_col: string, phones: string[]) => ({
            then: (
              resolve: (
                r: { data: unknown[]; error: null }
              ) => unknown
            ) =>
              resolve({
                data: state.contacts.filter((c) =>
                  phones.includes(c.phone_normalized as string)
                ),
                error: null,
              }),
          }),
        };
        return b;
      }
      throw new Error(`unexpected table: ${table}`);
    },
  };

  const admin = {
    from(table: string) {
      if (table === 'whatsapp_config') {
        return {
          update: (patch: Record<string, unknown>) => {
            state.healthWrites.push(patch);
            return { eq: async () => ({ error: null }) };
          },
        };
      }
      throw new Error(`unexpected admin table: ${table}`);
    },
  };

  const requireRole = vi.fn();
  const sendTemplateMessage = vi.fn();

  return { state, supabase, admin, requireRole, sendTemplateMessage };
});

vi.mock('@/lib/auth/account', () => ({
  requireRole: h.requireRole,
  toErrorResponse: () =>
    new Response(JSON.stringify({ error: 'internal' }), { status: 500 }),
}));
vi.mock('@/lib/agency/billing', () => ({
  isAccountBlocked: vi.fn(async () => false),
}));
vi.mock('@/lib/flows/admin-client', () => ({
  supabaseAdmin: () => h.admin,
}));
vi.mock('@/lib/whatsapp/encryption', () => ({
  decrypt: (v: string) => `plain:${v}`,
}));
vi.mock('@/lib/whatsapp/meta-api', () => ({
  sendTemplateMessage: h.sendTemplateMessage,
  getPhoneNumberHealth: vi.fn(),
}));
vi.mock('@/lib/whatsapp/template-body', () => ({
  resolveTemplateRow: vi.fn(async () => ({
    row: null,
    language: 'en_US',
    malformed: false,
  })),
}));

import { POST } from './route';
import { CONSENT_REQUIRED_MESSAGE } from '@/lib/whatsapp/consent';
import { QUALITY_RED_REASON } from '@/lib/whatsapp/send-health';

function broadcastRequest(phones: string[]) {
  return new Request('https://x.test/api/whatsapp/broadcast', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recipients: phones.map((phone) => ({ phone, params: [] })),
      template_name: 'promo',
      template_language: 'en_US',
    }),
  });
}

function healthyConfig(overrides: Record<string, unknown> = {}) {
  return {
    phone_number_id: 'pn-1',
    access_token: 'enc',
    health_state: 'connected',
    health_quality: 'GREEN',
    health_checked_at: new Date().toISOString(),
    ...overrides,
  };
}

function optedInContact(id: string, normalized: string) {
  return {
    id,
    phone_normalized: normalized,
    opt_in_status: 'opted_in',
    do_not_contact: false,
  };
}

beforeEach(() => {
  h.state.config = healthyConfig();
  h.state.contacts = [];
  h.state.healthWrites = [];
  h.sendTemplateMessage.mockReset();
  h.requireRole.mockReset();
  h.requireRole.mockResolvedValue({
    supabase: h.supabase,
    accountId: 'acct-1',
    userId: 'user-1',
  });
});

describe('POST /api/whatsapp/broadcast — ban-prevention gates', () => {
  it('sends to opted-in contacts and reports paused: false', async () => {
    h.state.contacts = [
      optedInContact('c1', '14155550101'),
      optedInContact('c2', '14155550102'),
    ];
    h.sendTemplateMessage.mockResolvedValue({ messageId: 'wamid.ok' });

    const res = await POST(
      broadcastRequest(['+14155550101', '+14155550102'])
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      total: 2,
      sent: 2,
      failed: 0,
      paused: false,
    });
    expect(h.sendTemplateMessage).toHaveBeenCalledTimes(2);
  });

  it('rejects recipients with unknown/opted-out/missing consent without calling Meta', async () => {
    h.state.contacts = [
      optedInContact('c1', '14155550101'),
      {
        id: 'c2',
        phone_normalized: '14155550102',
        opt_in_status: 'opted_out',
        do_not_contact: true,
      },
      {
        id: 'c3',
        phone_normalized: '14155550103',
        opt_in_status: 'unknown',
        do_not_contact: false,
      },
    ];
    h.sendTemplateMessage.mockResolvedValue({ messageId: 'wamid.ok' });

    const res = await POST(
      broadcastRequest([
        '+14155550101',
        '+14155550102',
        '+14155550103',
        '+14155550104', // no contact row at all
      ])
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      success: true,
      total: 4,
      sent: 1,
      failed: 3,
      paused: false,
    });
    expect(h.sendTemplateMessage).toHaveBeenCalledTimes(1);
    expect(h.sendTemplateMessage).toHaveBeenCalledWith(
      expect.objectContaining({ to: '14155550101' })
    );
    const failed = body.results.filter(
      (r: { status: string }) => r.status === 'failed'
    );
    expect(failed).toHaveLength(3);
    for (const r of failed) {
      expect(r.error).toBe(CONSENT_REQUIRED_MESSAGE);
    }
  });

  it('returns 423 sending_paused when the stored health snapshot blocks bulk sending', async () => {
    h.state.config = healthyConfig({
      health_quality: 'RED',
    });
    h.state.contacts = [optedInContact('c1', '14155550101')];

    const res = await POST(broadcastRequest(['+14155550101']));

    expect(res.status).toBe(423);
    expect(await res.json()).toEqual({
      code: 'sending_paused',
      error: QUALITY_RED_REASON,
    });
    expect(h.sendTemplateMessage).not.toHaveBeenCalled();
  });

  it('returns 423 when a timed rate-limit pause is still active', async () => {
    h.state.config = healthyConfig({
      sending_paused_at: new Date().toISOString(),
      sending_paused_until: new Date(
        Date.now() + 10 * 60 * 1000
      ).toISOString(),
      sending_pause_code: 'rate_limit',
      sending_pause_reason: 'Meta rate limit',
    });
    h.state.contacts = [optedInContact('c1', '14155550101')];

    const res = await POST(broadcastRequest(['+14155550101']));

    expect(res.status).toBe(423);
    expect(await res.json()).toEqual({
      code: 'sending_paused',
      error: 'Meta rate limit',
    });
    expect(h.sendTemplateMessage).not.toHaveBeenCalled();
  });

  it('trips on a Meta rate-limit error, persists a pause, and defers the rest of the batch', async () => {
    h.state.config = healthyConfig();
    h.state.contacts = [
      optedInContact('c1', '14155550101'),
      optedInContact('c2', '14155550102'),
    ];
    h.sendTemplateMessage.mockRejectedValue(
      new Error('(#80007) Rate limit hit')
    );

    const res = await POST(
      broadcastRequest(['+14155550101', '+14155550102'])
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.paused).toBe(true);
    expect(body.pause_reason).toContain('Rate limit hit');
    expect(body.sent).toBe(0);
    expect(body.failed).toBe(1);
    expect(body.results).toHaveLength(2);
    expect(body.results[0]).toMatchObject({
      phone: '+14155550101',
      status: 'failed',
      error: '(#80007) Rate limit hit',
    });
    expect(body.results[1]).toMatchObject({
      phone: '+14155550102',
      status: 'failed',
      deferred: true,
      error: body.pause_reason,
    });
    expect(h.sendTemplateMessage).toHaveBeenCalledTimes(1);

    expect(h.state.healthWrites).toHaveLength(1);
    expect(h.state.healthWrites[0]).toMatchObject({
      sending_pause_code: 'rate_limit',
      sending_pause_reason: expect.stringContaining('Rate limit hit'),
    });
    expect(typeof h.state.healthWrites[0].sending_paused_until).toBe('string');
  });
});
