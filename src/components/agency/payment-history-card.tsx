'use client';

// ============================================================
// PaymentHistoryCard — the ledger of manual payments recorded for
// one workspace (most recent first).
// ============================================================

import { useLocale, useTranslations } from 'next-intl';
import { ReceiptText } from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatMoney } from '@/lib/agency/billing';
import type { AgencyPayment } from '@/lib/agency/types';

import { formatBillingDate } from './agency-format';

export function PaymentHistoryCard({ payments }: { payments: AgencyPayment[] }) {
  const t = useTranslations('Agency');
  const tBilling = useTranslations('Billing');
  const locale = useLocale();

  const methodLabel = (method: string): string => {
    if (
      ['upi', 'bank_transfer', 'cash', 'card', 'razorpay', 'other'].includes(
        method,
      )
    ) {
      return tBilling(`methods.${method}`);
    }
    return method;
  };

  const coverageLabel = (payment: AgencyPayment): string => {
    const start = formatBillingDate(payment.periodStart, locale);
    const end = formatBillingDate(payment.periodEnd, locale);
    if (start && end) return tBilling('panel.periodRange', { start, end });
    return end || start || '—';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary-text">
            <ReceiptText className="h-4 w-4" />
          </span>
          {t('detail.paymentsTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {payments.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t('detail.paymentsEmpty')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('detail.paymentDate')}</TableHead>
                  <TableHead>{t('detail.paymentAmount')}</TableHead>
                  <TableHead>{t('detail.paymentMethod')}</TableHead>
                  <TableHead>{t('detail.paymentReference')}</TableHead>
                  <TableHead>{t('detail.paymentPeriod')}</TableHead>
                  <TableHead>{t('detail.paymentNotes')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatBillingDate(payment.paidAt, locale) || '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {formatMoney(payment.amount, payment.currency, locale)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {methodLabel(payment.method)}
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate">
                      {payment.reference || '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {coverageLabel(payment)}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">
                      {payment.notes || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
