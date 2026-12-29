'use client';

// ============================================================
// BillingPanel — Settings → Billing (client-facing).
//
// Shows the workspace plan, effective status, paid-until date, grace
// window, and manual payment history. Read-only: payments are
// recorded by the agency console and appear here automatically.
// ============================================================

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  ReceiptText,
  RefreshCw,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatMoney } from '@/lib/agency/billing';
import type {
  BillingPaymentPublic,
  BillingPublicJson,
  BillingResponse,
} from '@/lib/agency/types';
import { cn } from '@/lib/utils';

import { SettingsPanelHead } from './settings-panel-head';

const KNOWN_METHODS = [
  'upi',
  'bank_transfer',
  'cash',
  'card',
  'razorpay',
  'other',
] as const;

const STATUS_STYLES: Record<string, string> = {
  active:
    'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  trial: 'border-primary/40 bg-primary/10 text-primary-text',
  overdue:
    'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  suspended: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
};

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    // Billing dates are UTC end-of-day instants (bare YYYY-MM-DD becomes
    // 23:59:59.999Z), so format in UTC to keep the calendar date stable.
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function BillingPanel() {
  const t = useTranslations('Billing');
  const locale = useLocale();
  const [data, setData] = useState<BillingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/billing', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as BillingResponse;
      setData(payload);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const methodLabel = (method: string): string => {
    if ((KNOWN_METHODS as readonly string[]).includes(method)) {
      return t(`methods.${method}`);
    }
    return method;
  };

  const periodLabel = (payment: BillingPaymentPublic): string => {
    const start = formatDate(payment.period_start, locale);
    const end = formatDate(payment.period_end, locale);
    if (start && end) {
      return t('panel.periodRange', { start, end });
    }
    return end || start || t('panel.none');
  };

  return (
    <div>
      <SettingsPanelHead
        title={t('panel.title')}
        description={t('panel.description')}
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw
              className={cn('h-4 w-4', loading && 'animate-spin')}
            />
            {t('panel.refresh')}
          </Button>
        }
      />

      {loading && !data ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('panel.loading')}
          </CardContent>
        </Card>
      ) : error && !data ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
            <p className="text-sm text-muted-foreground">{t('panel.loadError')}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              {t('panel.retry')}
            </Button>
          </CardContent>
        </Card>
      ) : data ? (
        <BillingContent
          billing={data.billing}
          payments={data.payments}
          locale={locale}
          methodLabel={methodLabel}
          periodLabel={periodLabel}
        />
      ) : null}
    </div>
  );
}

function BillingContent({
  billing,
  payments,
  locale,
  methodLabel,
  periodLabel,
}: {
  billing: BillingPublicJson;
  payments: BillingPaymentPublic[];
  locale: string;
  methodLabel: (method: string) => string;
  periodLabel: (payment: BillingPaymentPublic) => string;
}) {
  const t = useTranslations('Billing');
  const paidUntil = formatDate(billing.periodEnd, locale);
  const graceEnds = formatDate(billing.graceEndsAt, locale);

  return (
    <div className="space-y-5">
      {billing.blocked ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4"
        >
          <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
          <div>
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">
              {t('panel.suspendedTitle')}
            </p>
            <p className="mt-0.5 text-sm text-red-700/85 dark:text-red-300/85">
              {billing.suspendedReason === 'manual'
                ? t('panel.suspendedManual')
                : t('panel.suspendedBody')}
            </p>
          </div>
        </div>
      ) : billing.inGrace ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              {t('panel.overdueTitle')}
            </p>
            <p className="mt-0.5 text-sm text-amber-800/85 dark:text-amber-300/85">
              {t('panel.overdueBody', { date: graceEnds })}
            </p>
          </div>
        </div>
      ) : billing.status === 'trial' ? (
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary-text" />
          <div>
            <p className="text-sm font-semibold text-foreground">
              {t('panel.trialTitle')}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {paidUntil
                ? t('panel.trialBody', { date: paidUntil })
                : t('panel.activeNote')}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p className="text-sm font-medium text-foreground">
            {t('panel.activeNote')}
          </p>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary-text">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base">
                {billing.plan || t('panel.noPlan')}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {t('panel.monthlyFeeLabel')}:{' '}
                <span className="font-medium text-foreground">
                  {billing.monthlyFee > 0
                    ? formatMoney(billing.monthlyFee, billing.currency, locale)
                    : t('panel.none')}
                </span>
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              'px-2.5 py-1 text-xs font-semibold',
              STATUS_STYLES[billing.status] ?? STATUS_STYLES.active,
            )}
          >
            {t(`status.${billing.status}`)}
          </Badge>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t('panel.statusLabel')}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {t(`status.${billing.status}`)}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t('panel.paidUntilLabel')}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {paidUntil || t('panel.noExpiry')}
              </dd>
              {billing.periodEnd && !billing.blocked ? (
                <dd className="mt-0.5 text-xs text-muted-foreground">
                  {billing.isOverdue
                    ? t('panel.overdueBy', { days: billing.daysOverdue })
                    : billing.daysUntilDue === 0
                      ? t('panel.dueToday')
                      : billing.daysUntilDue !== null
                        ? t('panel.daysLeft', { days: billing.daysUntilDue })
                        : null}
                </dd>
              ) : null}
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t('panel.graceLabel')}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {t('panel.graceValue', { days: billing.graceDays })}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary-text" />
        <div>
          <p className="text-sm font-semibold text-foreground">
            {t('panel.paymentNoteTitle')}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('panel.paymentNote')}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary-text">
            <ReceiptText className="h-4 w-4" />
          </div>
          <CardTitle className="text-base">{t('panel.historyTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t('panel.historyEmpty')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('panel.historyDate')}</TableHead>
                    <TableHead>{t('panel.historyAmount')}</TableHead>
                    <TableHead>{t('panel.historyMethod')}</TableHead>
                    <TableHead>{t('panel.historyReference')}</TableHead>
                    <TableHead>{t('panel.historyPeriod')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(payment.paid_at, locale) || t('panel.none')}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium">
                        {formatMoney(payment.amount, payment.currency, locale)}
                      </TableCell>
                      <TableCell>{methodLabel(payment.method)}</TableCell>
                      <TableCell className="max-w-[220px] truncate">
                        {payment.reference || t('panel.none')}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {periodLabel(payment)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
