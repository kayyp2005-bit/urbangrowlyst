import type { ReactNode } from "react";
import Link from "next/link";

import { CrmLogoMark, CrmWordmark } from "@/components/layout/crm-logo";
import { siteConfig } from "@/marketing/config/site";

/**
 * Shared chrome for /login, /signup, /forgot-password and /reset-password.
 *
 * Desktop is a split press sheet: a forest-deep brand panel on the left
 * (dot field, website tagline, counter slip) and the paper form card on
 * the right. Small screens keep only the card with a compact wordmark.
 * Behaviour lives in the pages — this component is presentation only.
 */
export function AuthShell({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="crm-scope grain min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      {/* ---------- Brand panel (desktop) ---------- */}
      <aside className="crm-dot-field-light relative hidden flex-col justify-between overflow-hidden bg-[var(--forest-deep)] p-10 text-[var(--paper)] lg:flex xl:p-14">
        {/* Corner registration marks — print-shop trim cues. */}
        <span
          aria-hidden
          className="pointer-events-none absolute top-5 left-5 h-6 w-6 border-t-2 border-l-2 border-[var(--paper)]/35"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute right-5 bottom-5 h-6 w-6 border-r-2 border-b-2 border-[var(--paper)]/35"
        />

        <div className="relative flex items-center justify-between gap-4">
          <Link
            href="/"
            className="group flex items-center gap-2.5"
            aria-label={`${siteConfig.name} home`}
          >
            <CrmLogoMark
              tone="light"
              className="size-11 transition-transform duration-200 group-hover:-rotate-3"
            />
            <CrmWordmark tone="light" className="[&>span:first-child]:text-2xl" />
          </Link>
          <span className="crm-stamp text-[var(--marigold)]">Counter CRM</span>
        </div>

        <div className="relative max-w-xl py-10">
          <div
            aria-hidden
            className="mb-7 flex gap-1.5"
          >
            <span className="h-2.5 w-14 border-2 border-[var(--ink)] bg-[var(--tomato)]" />
            <span className="h-2.5 w-6 border-2 border-[var(--ink)] bg-[var(--marigold)]" />
            <span className="h-2.5 w-3 border-2 border-[var(--ink)] bg-[var(--paper)]" />
          </div>
          <p className="font-display text-[clamp(3.1rem,5.4vw,5.25rem)] leading-[0.88] font-extrabold tracking-[0.008em] text-[var(--paper)] uppercase">
            From Google search to{" "}
            <span className="text-[var(--marigold)]">loyal customer.</span>
          </p>
          <p className="mt-7 max-w-md text-base leading-relaxed text-[var(--paper)]/75">
            {siteConfig.trustLine}.
          </p>
        </div>

        {/* Counter slip — a small printed receipt from the shop floor. */}
        <div className="relative flex items-end justify-between gap-6">
          <div className="w-72 rotate-[-2deg] rounded-[2px] border-2 border-[var(--ink)] bg-[var(--paper-light)] p-4 text-[var(--ink)] shadow-[6px_6px_0_0_var(--marigold)]">
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold tracking-[0.14em] uppercase">
              <span>Counter ledger</span>
              <span>No. 001</span>
            </div>
            <div className="crm-cut-line my-3" />
            <ul className="space-y-1.5 font-mono text-[11px] tracking-[0.02em]">
              <li className="flex justify-between gap-3">
                <span>New enquiry</span>
                <span className="font-semibold text-[var(--tomato-dark)]">+1</span>
              </li>
              <li className="flex justify-between gap-3">
                <span>Follow-up booked</span>
                <span className="font-semibold text-[var(--forest)]">+1</span>
              </li>
              <li className="flex justify-between gap-3">
                <span>Review earned</span>
                <span className="font-semibold text-[var(--tomato-dark)]">5★</span>
              </li>
            </ul>
            <div className="crm-cut-line my-3" />
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold tracking-[0.14em] uppercase">
              <span>Every customer counts</span>
              <span aria-hidden>▮▮</span>
            </div>
          </div>
          <p className="hidden max-w-[11rem] pb-1 text-right font-mono text-[10px] leading-relaxed tracking-[0.14em] text-[var(--paper)]/55 uppercase xl:block">
            WhatsApp conversations, leads &amp; follow-ups in one ledger.
          </p>
        </div>
      </aside>

      {/* ---------- Form side ---------- */}
      <section className="crm-dot-field relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="group mb-8 inline-flex items-center gap-2.5 lg:hidden"
            aria-label={`${siteConfig.name} home`}
          >
            <CrmLogoMark tone="dark" className="size-10" />
            <CrmWordmark tone="dark" />
          </Link>

          <div className="rounded-lg border-2 border-foreground/85 bg-card p-6 shadow-[6px_6px_0_0_var(--crm-shadow-strong)] sm:p-8">
            <div className="mb-6 flex items-start gap-4">
              {icon ? (
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border-2 border-foreground bg-[var(--marigold)] text-[var(--ink)] shadow-[2px_2px_0_0_var(--crm-shadow-strong)] [&_svg]:h-5 [&_svg]:w-5">
                  {icon}
                </span>
              ) : null}
              <div className="min-w-0">
                <h1 className="font-display text-[2rem] leading-[0.92] font-extrabold tracking-[0.015em] text-foreground uppercase sm:text-[2.35rem]">
                  {title}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            </div>
            {children}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 font-mono text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            <span>UrbanGrowlyst · The counter</span>
            <Link
              href="/"
              className="underline decoration-1 underline-offset-4 transition-colors hover:text-foreground"
            >
              urbangrowlyst.in
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
