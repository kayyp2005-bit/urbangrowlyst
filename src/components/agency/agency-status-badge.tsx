'use client';

import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import type { EffectiveBillingStatus } from '@/lib/agency/billing';
import { cn } from '@/lib/utils';

import { BILLING_STATUS_BADGE } from './agency-format';

/** Small coloured pill for a workspace's effective billing status. */
export function AgencyStatusBadge({
  status,
  className,
}: {
  status: EffectiveBillingStatus;
  className?: string;
}) {
  const t = useTranslations('Billing');
  return (
    <Badge
      variant="outline"
      className={cn(
        'px-2.5 py-0.5 text-xs font-semibold',
        BILLING_STATUS_BADGE[status] ?? BILLING_STATUS_BADGE.active,
        className,
      )}
    >
      {t(`status.${status}`)}
    </Badge>
  );
}
