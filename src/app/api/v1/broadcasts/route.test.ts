import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  afterCallbacks: [] as Array<() => unknown>,
  createBroadcast: vi.fn(),
  deliverBroadcast: vi.fn(async () => {}),
}));

vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: (callback: () => unknown) => {
    mocks.afterCallbacks.push(callback);
  },
}));

vi.mock('@/lib/auth/api-context', () => ({
  requireApiKey: vi.fn(async () => ({
    supabase: { __client: 'api' },
    accountId: 'acct-1',
  })),
}));

vi.mock('@/lib/api/v1/contacts', () => ({
  resolveAuditUserId: vi.fn(async () => 'audit-1'),
  ContactError: class ContactError extends Error {},
}));

vi.mock('@/lib/whatsapp/broadcast-core', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/whatsapp/broadcast-core')>();
  return {
    ...actual,
    createBroadcast: mocks.createBroadcast,
    deliverBroadcast: mocks.deliverBroadcast,
  };
});

import { POST } from './route';
import { BroadcastError, type CreatedBroadcastPlan } from '@/lib/whatsapp/broadcast-core';
import { CONSENT_REQUIRED_MESSAGE } from '@/lib/whatsapp/consent';

function broadcastRequest() {
  return new Request('https://x.test/api/v1/broadcasts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      template_name: 'promo',
      recipients: [{ to: '+14155550123' }],
    }),
  });
}

function plan(overrides: Partial<CreatedBroadcastPlan> = {}): CreatedBroadcastPlan {
  return {
    broadcastId: 'bc-1',
    accountId: 'acct-1',
    templateName: 'promo',
    templateLanguage: 'en_US',
    phoneNumberId: 'pn-1',
    accessToken: 'tok',
    templateRow: null,
    planned: [
      {
        recipientRowId: 'r-1',
        contactId: 'c1',
        phone: '14155550123',
        params: [],
      },
    ],
    rejected: 1,
    duplicates: 0,
    skippedNoConsent: 3,
    ...overrides,
  };
}

beforeEach(() => {
  mocks.afterCallbacks = [];
  mocks.createBroadcast.mockReset();
  mocks.deliverBroadcast.mockReset();
});

describe('POST /api/v1/broadcasts', () => {
  it('reports skipped_no_consent alongside accepted/rejected counts', async () => {
    const created = plan();
    mocks.createBroadcast.mockResolvedValue(created);

    const res = await POST(broadcastRequest());

    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({
      data: {
        broadcast_id: 'bc-1',
        status: 'sending',
        total_recipients: 1,
        accepted: 1,
        rejected: 1,
        duplicates: 0,
        skipped_no_consent: 3,
      },
    });
    expect(mocks.afterCallbacks).toHaveLength(1);
    await mocks.afterCallbacks[0]();
    expect(mocks.deliverBroadcast).toHaveBeenCalledWith(
      { __client: 'api' },
      created
    );
  });

  it('maps consent_required and sending_paused BroadcastErrors to their statuses', async () => {
    mocks.createBroadcast.mockRejectedValueOnce(
      new BroadcastError('consent_required', CONSENT_REQUIRED_MESSAGE, 400)
    );
    let res = await POST(broadcastRequest());
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: 'consent_required', message: CONSENT_REQUIRED_MESSAGE },
    });

    mocks.createBroadcast.mockRejectedValueOnce(
      new BroadcastError('sending_paused', 'Quality is RED', 423)
    );
    res = await POST(broadcastRequest());
    expect(res.status).toBe(423);
    expect(await res.json()).toEqual({
      error: { code: 'sending_paused', message: 'Quality is RED' },
    });
  });
});
