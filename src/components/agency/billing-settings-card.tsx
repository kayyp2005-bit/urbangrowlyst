'use client';

// ============================================================
// BillingSettingsCard — plan, fee, paid-until, grace, notes,
// and the manual suspend / reactivate switch.
// ============================================================

import { useEffect, useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Ban,
  CreditCard,
  Loader2,
  PlayCircle,
  Save,
} from 'lucide-react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { BillingJson } from '@/lib/agency/types';
import { cn } from '@/lib/utils';

import { AgencyStatusBadge } from './agency-status-badge';
import { formatBillingDate, toDateInputValue } from './agency-format';

export function BillingSettingsCard({
  accountId,
  billing,
  onUpdated,
}: {
  accountId: string;
  billing: BillingJson;
  onUpdated: (billing: BillingJson) => void;
}) {
  const t = useTranslations('Agency');
  const locale = useLocale();

  const [plan, setPlan] = useState(billing.plan ?? '');
  const [monthlyFee, setMonthlyFee] = useState(
    billing.monthlyFee > 0 ? String(billing.monthlyFee) : '',
  );
  const [currency, setCurrency] = useState(billing.currency || 'INR');
  const [periodEnd, setPeriodEnd] = useState(
    toDateInputValue(billing.periodEnd),
  );
  const [graceDays, setGraceDays] = useState(String(billing.graceDays));
  const [notes, setNotes] = useState(billing.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Re-sync the form whenever the server state changes (save, payment,
  // suspend/reactivate) so the inputs never drift from the stored row.
  useEffect(() => {
    setPlan(billing.plan ?? '');
    setMonthlyFee(billing.monthlyFee > 0 ? String(billing.monthlyFee) : '');
    setCurrency(billing.currency || 'INR');
    setPeriodEnd(toDateInputValue(billing.periodEnd));
    setGraceDays(String(billing.graceDays));
    setNotes(billing.notes ?? '');
  }, [billing]);

  const suspended = billing.storedStatus === 'suspended';
  const paidUntil = formatBillingDate(billing.periodEnd, locale);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/agency/accounts/${accountId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: plan.trim() || null,
          monthlyFee: monthlyFee.trim() === '' ? 0 : Number(monthlyFee),
          currency: currency.trim() || 'INR',
          periodEnd: periodEnd || null,
          graceDays:
            graceDays.trim() === '' ? billing.graceDays : Number(graceDays),
          notes: notes.trim() || null,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(payload.error || t('detail.saveFailed'));
        return;
      }
      onUpdated(payload.billing as BillingJson);
      toast.success(t('detail.saved'));
    } catch (err) {
      console.error('[agency] billing save failed:', err);
      toast.error(t('detail.saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle() {
    setToggling(true);
    try {
      const res = await fetch(`/api/agency/accounts/${accountId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: suspended ? 'active' : 'suspended' }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(payload.error || t('detail.saveFailed'));
        return;
      }
      onUpdated(payload.billing as BillingJson);
      setConfirmOpen(false);
      toast.success(
        suspended ? t('detail.reactivatedToast') : t('detail.suspendedToast'),
      );
    } catch (err) {
      console.error('[agency] suspend toggle failed:', err);
      toast.error(t('detail.saveFailed'));
    } finally {
      setToggling(false);
    }
  }

  const suspendedReasonLabel =
    billing.suspendedReason === 'auto_overdue'
      ? t('detail.reasonAuto')
      : t('detail.reasonManual');

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary-text">
              <CreditCard className="h-4 w-4" />
            </span>
            {t('detail.billingTitle')}
          </CardTitle>
          <CardDescription className="mt-2 max-w-[62ch]">
            {t('detail.billingDesc')}
          </CardDescription>
        </div>
        <AgencyStatusBadge status={billing.status} />
      </CardHeader>
      <CardContent className="space-y-5">
        {billing.blocked ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
          >
            <Ban className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-0.5">
              {billing.suspendedAt ? (
                <p>
                  {t('detail.suspendedNote', {
                    date: formatBillingDate(billing.suspendedAt, locale),
                    reason: suspendedReasonLabel,
                  })}
                </p>
              ) : null}
              <p className="text-red-700/85 dark:text-red-300/85">
                {billing.periodEnd
                  ? `${t('overdueBy', { days: billing.daysOverdue })} · ${t('paidUntil', { date: paidUntil })}`
                  : t('detail.suspendBody')}
              </p>
            </div>
          </div>
        ) : billing.isOverdue ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              {t('overdueBy', { days: billing.daysOverdue })} ·{' '}
              {t('paidUntil', { date: paidUntil })}
            </p>
          </div>
        ) : billing.periodEnd ? (
          <p className="text-sm text-muted-foreground">
            {t('paidUntil', { date: paidUntil })}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{t('noExpiry')}</p>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="agency-plan">{t('detail.planLabel')}</Label>
              <Input
                id="agency-plan"
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                placeholder={t('detail.planPlaceholder')}
                maxLength={80}
                disabled={saving}
              />
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="agency-fee">{t('detail.monthlyFeeLabel')}</Label>
                <Input
                  id="agency-fee"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  disabled={saving}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agency-currency">
                  {t('detail.currencyLabel')}
                </Label>
                <Input
                  id="agency-currency"
                  value={currency}
                  onChange={(e) =>
                    setCurrency(e.target.value.toUpperCase().slice(0, 3))
                  }
                  maxLength={3}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agency-period-end">
                {t('detail.periodEndLabel')}
              </Label>
              <Input
                id="agency-period-end"
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                {t('detail.periodEndHint')}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="agency-grace">{t('detail.graceDaysLabel')}</Label>
              <Input
                id="agency-grace"
                type="number"
                min={0}
                max={60}
                step={1}
                value={graceDays}
                onChange={(e) => setGraceDays(e.target.value)}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                {t('detail.graceDaysHint')}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="agency-notes">{t('detail.notesLabel')}</Label>
            <Textarea
              id="agency-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('detail.notesPlaceholder')}
              maxLength={2000}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant={suspended ? 'default' : 'destructive'}
              onClick={() => setConfirmOpen(true)}
              disabled={toggling || saving}
              className={cn(!suspended && 'border border-destructive/30')}
            >
              {suspended ? (
                <PlayCircle className="h-4 w-4" />
              ) : (
                <Ban className="h-4 w-4" />
              )}
              {suspended ? t('detail.reactivate') : t('detail.suspend')}
            </Button>
            <Button type="submit" disabled={saving || toggling}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? t('detail.saving') : t('detail.save')}
            </Button>
          </div>
        </form>
      </CardContent>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!toggling) setConfirmOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {suspended ? t('detail.reactivateTitle') : t('detail.suspendTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {suspended ? t('detail.reactivateBody') : t('detail.suspendBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={toggling}>
              {t('detail.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant={suspended ? 'default' : 'destructive'}
              onClick={handleToggle}
              disabled={toggling}
            >
              {toggling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('detail.saving')}
                </>
              ) : suspended ? (
                t('detail.reactivateConfirm')
              ) : (
                t('detail.suspendConfirm')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
