"use client";

// ============================================================
// BillingBanner — dues reminder shown above every dashboard page.
//
//   • blocked (suspended / past grace) → red banner explaining that
//     data stays accessible but sends, campaigns and AI are paused.
//   • overdue but inside grace          → amber banner with the date
//     the grace window ends.
//
// Refetches on navigation so a payment recorded in the Agency Console
// clears the banner as soon as the client moves between pages. Fails
// quiet: a billing lookup error renders nothing.
// ============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, ArrowRight, Ban } from "lucide-react";

import type { BillingPublicJson, BillingResponse } from "@/lib/agency/types";

function formatDate(iso: string | null, locale: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    // Billing dates are stored as UTC end-of-day instants (a bare
    // YYYY-MM-DD becomes 23:59:59.999Z), so format in UTC to keep the
    // calendar date identical to what the agency entered.
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function BillingBanner() {
  const t = useTranslations("Billing");
  const locale = useLocale();
  const pathname = usePathname();
  const [billing, setBilling] = useState<BillingPublicJson | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/billing", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as BillingResponse;
        return data?.billing ?? null;
      })
      .then((next) => {
        if (!cancelled) setBilling(next);
      })
      .catch(() => {
        if (!cancelled) setBilling(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!billing) return null;
  if (!billing.blocked && !billing.inGrace) return null;

  const blocked = billing.blocked;
  const graceEnds = formatDate(billing.graceEndsAt, locale);

  return (
    <div
      role="alert"
      data-testid="billing-banner"
      data-billing-state={blocked ? "suspended" : "overdue"}
      className={
        blocked
          ? "mb-4 flex flex-col gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 sm:flex-row sm:items-center"
          : "mb-4 flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center"
      }
    >
      <div
        className={
          blocked
            ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-red-600 dark:text-red-400"
            : "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400"
        }
      >
        {blocked ? (
          <Ban className="h-5 w-5" />
        ) : (
          <AlertTriangle className="h-5 w-5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={
            blocked
              ? "text-sm font-semibold text-red-700 dark:text-red-300"
              : "text-sm font-semibold text-amber-800 dark:text-amber-300"
          }
        >
          {blocked ? t("banner.suspendedTitle") : t("banner.overdueTitle")}
        </p>
        <p
          className={
            blocked
              ? "mt-0.5 text-sm text-red-700/85 dark:text-red-300/85"
              : "mt-0.5 text-sm text-amber-800/85 dark:text-amber-300/85"
          }
        >
          {blocked
            ? t("banner.suspendedBody")
            : t("banner.overdueBody", { date: graceEnds })}
        </p>
      </div>
      <Link
        href="/settings?tab=billing"
        className={
          blocked
            ? "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
            : "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-700"
        }
      >
        {t("banner.viewBilling")}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
