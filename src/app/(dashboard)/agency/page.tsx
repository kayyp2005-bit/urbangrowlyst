'use client';

// ============================================================
// Agency Console — every client workspace at a glance.
//
// Private to agency administrators (emails in AGENCY_ADMIN_EMAILS).
// The API enforces the allowlist server-side; this page just renders
// a friendly "agency access only" state on 401/403.
// ============================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
  AgencyAccountSummary,
  AgencyAccountsResponse,
} from '@/lib/agency/types';
import { cn } from '@/lib/utils';

import AddClientDialog from '@/components/agency/add-client-dialog';
import { formatBillingDate } from '@/components/agency/agency-format';
import { AgencyStatusBadge } from '@/components/agency/agency-status-badge';

type LoadState = 'loading' | 'ready' | 'error' | 'forbidden';

export default function AgencyPage() {
  const t = useTranslations('Agency');
  const locale = useLocale();
  const [state, setState] = useState<LoadState>('loading');
  const [data, setData] = useState<AgencyAccountsResponse | null>(null);
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const res = await fetch('/api/agency/accounts', { cache: 'no-store' });
      if (res.status === 401 || res.status === 403) {
        setData(null);
        setState('forbidden');
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as AgencyAccountsResponse;
      setData(payload);
      setState('ready');
    } catch (err) {
      console.error('[agency] load failed:', err);
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const accounts = useMemo(() => {
    const all = data?.accounts ?? [];
    const needle = query.trim().toLowerCase();
    if (!needle) return all;
    return all.filter((account) =>
      [account.name, account.owner?.name, account.owner?.email]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLowerCase().includes(needle)),
    );
  }, [data, query]);

  const summary = useMemo(() => {
    const all = data?.accounts ?? [];
    return {
      total: all.length,
      active: all.filter((a) => a.billing.status === 'active').length,
      trial: all.filter((a) => a.billing.status === 'trial').length,
      attention: all.filter(
        (a) => a.billing.status === 'overdue' || a.billing.status === 'suspended',
      ).length,
    };
  }, [data]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t('title')}
            </h1>
            <Badge
              variant="outline"
              className="border-primary/50 bg-primary-soft text-primary-text"
            >
              <Building2 className="h-3 w-3" />
              {t('badge')}
            </Badge>
          </div>
          <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
            {t('subtitle')}
          </p>
        </div>
        {state !== 'forbidden' ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setAddOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              {t('addClient.button')}
            </Button>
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
        ) : null}

      </div>

      {state === 'forbidden' ? (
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
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-2')}
            >
              {t('backToDashboard')}
            </Link>
          </CardContent>
        </Card>
      ) : state === 'loading' && !data ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('loading')}
          </CardContent>
        </Card>
      ) : state === 'error' && !data ? (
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
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              icon={Building2}
              label={t('summary.total')}
              value={summary.total}
              tone="neutral"
            />
            <SummaryCard
              icon={CheckCircle2}
              label={t('summary.active')}
              value={summary.active}
              tone="emerald"
            />
            <SummaryCard
              icon={Clock}
              label={t('summary.trial')}
              value={summary.trial}
              tone="primary"
            />
            <SummaryCard
              icon={AlertTriangle}
              label={t('summary.attention')}
              value={summary.attention}
              tone={summary.attention > 0 ? 'red' : 'neutral'}
            />
          </div>

          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  className="pl-8"
                  aria-label={t('searchPlaceholder')}
                />
              </div>

              {accounts.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {query.trim() ? t('emptyFilter') : t('empty')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('table.workspace')}</TableHead>
                        <TableHead>{t('table.owner')}</TableHead>
                        <TableHead>{t('table.plan')}</TableHead>
                        <TableHead>{t('table.status')}</TableHead>
                        <TableHead>{t('table.usage')}</TableHead>
                        <TableHead className="text-right">
                          {t('table.actions')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {accounts.map((account) => (
                        <AgencyAccountRow
                          key={account.id}
                          account={account}
                          locale={locale}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {state !== 'forbidden' ? (
        <AddClientDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          onCreated={() => void load()}
        />
      ) : null}
    </div>
  );
}

const SUMMARY_TONES: Record<string, string> = {
  neutral: 'border-foreground/15 bg-muted text-muted-foreground',
  emerald: 'border-emerald-600/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  primary: 'border-primary/30 bg-primary-soft text-primary-text',
  red: 'border-red-600/30 bg-red-500/10 text-red-600 dark:text-red-400',
};

function SummaryCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Building2;
  label: string;
  value: number;
  tone: keyof typeof SUMMARY_TONES;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border',
            SUMMARY_TONES[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            {label}
          </p>
          <p className="font-display text-[1.8rem] leading-none font-extrabold tracking-[0.01em] tabular-nums text-foreground">
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function AgencyAccountRow({
  account,
  locale,
}: {
  account: AgencyAccountSummary;
  locale: string;
}) {
  const t = useTranslations('Agency');
  const { billing, usage } = account;
  const paidUntil = formatBillingDate(billing.periodEnd, locale);
  const created = formatBillingDate(account.createdAt, locale);
  const feeLabel =
    billing.monthlyFee > 0
      ? t('table.perMonth', {
          amount: formatMoney(billing.monthlyFee, billing.currency, locale),
        })
      : null;

  return (
    <TableRow>
      <TableCell>
        <Link
          href={`/agency/${account.id}`}
          className="font-semibold text-foreground underline-offset-4 hover:text-primary-text hover:underline"
        >
          {account.name}
        </Link>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t('table.created', { date: created })}
        </p>
      </TableCell>
      <TableCell>
        {account.owner ? (
          <>
            <p className="font-medium text-foreground">
              {account.owner.name || account.owner.email || '—'}
            </p>
            {account.owner.name && account.owner.email ? (
              <p className="text-xs text-muted-foreground">
                {account.owner.email}
              </p>
            ) : null}
          </>
        ) : (
          <span className="text-xs text-muted-foreground">
            {t('table.noOwner')}
          </span>
        )}
      </TableCell>
      <TableCell>
        <p className="font-medium text-foreground">
          {billing.plan || t('table.noPlan')}
        </p>
        <p className="text-xs text-muted-foreground">
          {feeLabel ?? t('noPaymentMethod')}
        </p>
      </TableCell>
      <TableCell>
        <AgencyStatusBadge status={billing.status} />
        <p className="mt-1 text-xs text-muted-foreground">
          {billing.status === 'overdue'
            ? t('overdueBy', { days: billing.daysOverdue })
            : paidUntil
              ? t('paidUntil', { date: paidUntil })
              : t('noExpiry')}
        </p>
      </TableCell>
      <TableCell>
        <p className="text-xs text-muted-foreground">
          {t('table.usageContacts', { count: usage.contacts })} ·{' '}
          {t('table.usageConversations', { count: usage.conversations })}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t('table.usageMessages', { count: usage.messages30d })} ·{' '}
          {t('table.usageMembers', { count: usage.members })}
        </p>
      </TableCell>
      <TableCell className="text-right">
        <Link
          href={`/agency/${account.id}`}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
        >
          {t('table.manage')}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </TableCell>
    </TableRow>
  );
}
