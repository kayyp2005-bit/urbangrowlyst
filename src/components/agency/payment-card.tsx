'use client';

// ============================================================
// PaymentCard — record a manual payment (UPI / bank transfer / …).
//
// POSTs to /api/agency/accounts/[id]/payments, which calls the
// record_billing_payment RPC: extends paid-until, reactivates the
// workspace and writes the ledger row in one transaction.
// ============================================================

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { IndianRupee, Loader2, Plus } from 'lucide-react';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { BILLING_METHODS, type BillingMethod } from '@/lib/agency/billing';
import type { BillingJson } from '@/lib/agency/types';

import { todayDateInput } from './agency-format';

export function PaymentCard({
  accountId,
  billing,
  onRecorded,
}: {
  accountId: string;
  billing: BillingJson;
  onRecorded: (billing: BillingJson) => void;
}) {
  const t = useTranslations('Agency');
  const tBilling = useTranslations('Billing');

  const defaultAmount =
    billing.monthlyFee > 0 ? String(billing.monthlyFee) : '';
  const [amount, setAmount] = useState(defaultAmount);
  const [method, setMethod] = useState<BillingMethod>('upi');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState(todayDateInput());
  const [months, setMonths] = useState('1');
  const [periodEndOverride, setPeriodEndOverride] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/agency/accounts/${accountId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          method,
          reference: reference.trim() || null,
          notes: notes.trim() || null,
          paidAt: paidOn || null,
          months: months.trim() === '' ? 1 : Number(months),
          periodEnd: periodEndOverride || null,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(payload.error || t('detail.paymentFailed'));
        return;
      }
      onRecorded(payload.billing as BillingJson);
      toast.success(t('detail.paymentSuccess'));
      // Keep the default amount for the next installment, clear the
      // one-off fields, and reset the date to today.
      setAmount(billing.monthlyFee > 0 ? String(billing.monthlyFee) : '');
      setReference('');
      setNotes('');
      setPaidOn(todayDateInput());
      setMonths('1');
      setPeriodEndOverride('');
    } catch (err) {
      console.error('[agency] record payment failed:', err);
      toast.error(t('detail.paymentFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary-text">
            <IndianRupee className="h-4 w-4" />
          </span>
          {t('detail.paymentTitle')}
        </CardTitle>
        <CardDescription className="mt-1 max-w-[62ch]">
          {t('detail.paymentDesc')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="payment-amount">{t('detail.amountLabel')}</Label>
              <Input
                id="payment-amount"
                type="number"
                min={0.01}
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="payment-method">{t('detail.methodLabel')}</Label>
              <Select
                value={method}
                onValueChange={(value) => {
                  if (value) setMethod(value as BillingMethod);
                }}
                disabled={submitting}
              >
                <SelectTrigger id="payment-method" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BILLING_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {tBilling(`methods.${m}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="payment-reference">
                {t('detail.referenceLabel')}
              </Label>
              <Input
                id="payment-reference"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder={t('detail.referencePlaceholder')}
                maxLength={140}
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="payment-paid-on">{t('detail.paidOnLabel')}</Label>
              <Input
                id="payment-paid-on"
                type="date"
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="payment-months">{t('detail.monthsLabel')}</Label>
              <Input
                id="payment-months"
                type="number"
                min={1}
                max={36}
                step={1}
                value={months}
                onChange={(e) => setMonths(e.target.value)}
                disabled={submitting || periodEndOverride !== ''}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="payment-period-end">
                {t('detail.periodEndOverrideLabel')}
              </Label>
              <Input
                id="payment-period-end"
                type="date"
                value={periodEndOverride}
                onChange={(e) => setPeriodEndOverride(e.target.value)}
                disabled={submitting}
              />
              <p className="text-xs text-muted-foreground">
                {t('detail.periodEndOverrideHint')}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="payment-notes">
              {t('detail.paymentNotesLabel')}
            </Label>
            <Textarea
              id="payment-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
              disabled={submitting}
            />
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <Button type="submit" disabled={submitting || amount.trim() === ''}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {submitting
                ? t('detail.paymentSubmitting')
                : t('detail.paymentSubmit')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
