'use client';

// ============================================================
// Agency Console → Workspace detail.
//
// Owner contact, usage, plan/fee/period editor, suspend/reactivate,
// manual payment recording, payment history, owner password reset
// and the team roster — everything the agency needs for one client.
// ============================================================

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Mail,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type {
  AgencyAccountDetail,
  AgencyAccountDetailResponse,
  BillingJson,
} from '@/lib/agency/types';
import { cn } from '@/lib/utils';

import { AgencyStatusBadge } from '@/components/agency/agency-status-badge';
import { formatBillingDate } from '@/components/agency/agency-format';
import { BillingSettingsCard } from '@/components/agency/billing-settings-card';
import { DeleteClientCard } from '@/components/agency/delete-client-card';
import { PaymentCard } from '@/components/agency/payment-card';
import { PaymentHistoryCard } from '@/components/agency/payment-history-card';
import { PasswordResetCard } from '@/components/agency/password-reset-card';

type LoadState = 'loading' | 'ready' | 'notFound' | 'forbidden' | 'error';

function initialsOf(name: string | null | undefined, email: string | null | undefined) {
  const source = (name || email || '').trim();
  if (!source) return '?';
  const words = source.split(/[\s@._-]+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export default function AgencyAccountPage() {
  const t = useTranslations('Agency');
  const locale = useLocale();
  const params = useParams<{ accountId: string }>();
  const accountId = params?.accountId ?? '';

  const [state, setState] = useState<LoadState>('loading');
  const [detail, setDetail] = useState<AgencyAccountDetail | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!accountId) return;
      if (!silent) setState('loading');
      try {
        const res = await fetch(`/api/agency/accounts/${accountId}`, {
          cache: 'no-store',
        });
        if (res.status === 401 || res.status === 403) {
          setDetail(null);
          setState('forbidden');
          return;
        }
        if (res.status === 404) {
          setDetail(null);
          setState('notFound');
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = (await res.json()) as AgencyAccountDetailResponse;
        setDetail(payload);
        setState('ready');
      } catch (err) {
        console.error('[agency] detail load failed:', err);
        if (!silent) setState('error');
      }
    },
    [accountId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const applyBilling = useCallback(
    (billing: BillingJson) => {
      setDetail((prev) => (prev ? { ...prev, billing } : prev));
      // Refresh in the background so the payment ledger / suspension
      // timestamps catch up without blanking the page.
      void load(true);
    },
    [load],
  );

  const backLink = (
    <Link
      href="/agency"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" />
      {t('detail.back')}
    </Link>
  );

  if (state === 'loading' && !detail) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {backLink}
        <Card>
          <CardContent className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('detail.loading')}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (state === 'forbidden') {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {backLink}
        <Card className="mx-auto max-w-lg">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              {t('forbiddenTitle')}
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              {t('forbiddenBody')}
            </p>
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'mt-2',
              )}
            >
              {t('backToDashboard')}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (state === 'notFound') {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {backLink}
        <Card className="mx-auto max-w-lg">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              {t('detail.notFoundTitle')}
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              {t('detail.notFoundBody')}
            </p>
            <Link
              href="/agency"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'mt-2',
              )}
            >
              {t('detail.back')}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (state === 'error' || !detail) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {backLink}
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
            <p className="text-sm text-muted-foreground">{t('loadError')}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load()}
            >
              {t('retry')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { account, owner, billing, payments, members, usage } = detail;
  const created = formatBillingDate(account.createdAt, locale);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {backLink}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {account.name}
            </h1>
            <AgencyStatusBadge status={billing.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('table.created', { date: created })}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={state === 'loading'}
        >
          <RefreshCw
            className={cn('h-4 w-4', state === 'loading' && 'animate-spin')}
          />
          {t('refresh')}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              {t('detail.owner')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {owner ? (
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary-text">
                  {initialsOf(owner.name, owner.email)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {owner.name || owner.email || '—'}
                  </p>
                  {owner.email ? (
                    <a
                      href={`mailto:${owner.email}`}
                      className="mt-0.5 inline-flex items-center gap-1.5 text-sm break-all text-primary-text hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      {owner.email}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {t('detail.noEmail')}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t('table.noOwner')}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              {t('detail.usageTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <UsageStat
                value={usage.members}
                label={t('detail.usageMembers')}
              />
              <UsageStat
                value={usage.contacts}
                label={t('detail.usageContacts')}
              />
              <UsageStat
                value={usage.conversations}
                label={t('detail.usageConversations')}
              />
              <UsageStat
                value={usage.messages30d}
                label={t('detail.usageMessages')}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <BillingSettingsCard
        accountId={account.id}
        billing={billing}
        onUpdated={applyBilling}
      />

      <PaymentCard
        accountId={account.id}
        billing={billing}
        onRecorded={applyBilling}
      />

      <PaymentHistoryCard payments={payments} />

      <div className="grid gap-4 lg:grid-cols-2">
        <PasswordResetCard
          accountId={account.id}
          ownerEmail={owner?.email ?? null}
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary-text">
                <Users className="h-4 w-4" />
              </span>
              {t('detail.membersTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                {t('detail.membersEmpty')}
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {members.map((member) => (
                  <li
                    key={member.userId}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {member.name || member.email || '—'}
                      </p>
                      {member.email ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {member.email}
                        </p>
                      ) : null}
                    </div>
                    {member.accountRole ? (
                      <span className="shrink-0 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground capitalize">
                        {member.accountRole}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <DeleteClientCard accountId={account.id} workspaceName={account.name} />
    </div>
  );
}

function UsageStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-xl font-semibold tabular-nums text-foreground">
        {value.toLocaleString()}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
