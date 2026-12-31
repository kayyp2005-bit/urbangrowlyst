"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowUpRight, Menu, Phone, X } from "lucide-react"
import { siteConfig } from "@/marketing/config/site"
import { cn } from "@/marketing/lib/utils"
import styles from "../whatsapp-marketing-agent.module.css"
import { MarketingBrand } from "./marketing-brand"

const NAV = [
  { label: "Overview", href: "/whatsapp-marketing-agent" },
  { label: "Where it fits", href: "/whatsapp-marketing-agent/where-it-fits" },
  { label: "Example", href: "/whatsapp-marketing-agent/example" },
  { label: "How it works", href: "/whatsapp-marketing-agent/how-it-works" },
  { label: "Pricing", href: "/whatsapp-marketing-agent/pricing" },
  { label: "FAQ", href: "/whatsapp-marketing-agent/faq" },
]

export function MarketingNavbar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper">
      <div className="hidden border-b border-paper/20 bg-forest text-paper lg:block">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-1.5 sm:px-8">
          <Link
            href="/wacrm"
            className="label inline-flex items-center gap-1.5 rounded-sm text-marigold transition-colors hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"
          >
            ← WACRM overview · GBP Agent + WhatsApp Agent
          </Link>
          <a
            href={`tel:${siteConfig.phoneLink}`}
            className="label flex items-center gap-1.5 rounded-sm text-paper transition-colors hover:text-marigold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"
          >
            <Phone className="size-3" aria-hidden="true" />
            {siteConfig.phoneDisplay}
          </a>
        </div>
      </div>

      <nav aria-label="Main" className="mx-auto flex max-w-[1180px] items-stretch px-5 sm:px-8">
        <div className="flex flex-1 items-center py-2.5">
          <MarketingBrand />
        </div>

        <ul className="hidden items-stretch gap-4 lg:flex xl:gap-6">
          {NAV.map((item) => {
            const active = pathname === item.href
            return (
              <li key={item.href} className="flex">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "label flex items-center rounded-sm border-b-[3px] pt-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50",
                    active
                      ? "border-tomato text-ink"
                      : "border-transparent text-ink/70 hover:border-ink/20 hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="hidden items-center gap-3 pl-6 lg:flex xl:gap-4">
          <Link
            href="/login"
            className="btn-ghost whitespace-nowrap rounded-sm text-ink hover:text-tomato-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"
          >
            Sign in
          </Link>
          <Link
            href="/book-a-demo#demo-form"
            className="group inline-flex items-center gap-2 whitespace-nowrap rounded-sm border-2 border-ink bg-tomato px-4 py-2.5 font-sans text-sm font-bold text-paper-light shadow-[3px_3px_0_var(--ink)] transition-all hover:-translate-y-px hover:bg-tomato-dark hover:shadow-[4px_4px_0_var(--ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-tomato/35 motion-reduce:transition-none"
          >
            Book a demo
            <ArrowUpRight
              className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="flex items-center lg:hidden">
          <Link
            href="/login"
            className="mr-2 inline-flex h-11 items-center whitespace-nowrap rounded-sm border-2 border-ink bg-forest px-2.5 font-sans text-sm font-bold text-paper transition-colors hover:bg-forest-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:ring-offset-2 focus-visible:ring-offset-paper sm:mr-3 sm:px-4"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex items-center gap-2 rounded-sm border-l border-ink/20 px-3 py-4 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50 min-[360px]:px-2"
            aria-expanded={open}
            aria-controls="wa-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <span className="label max-[360px]:sr-only">{open ? "Close" : "Menu"}</span>
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="wa-mobile-menu"
          className={`${styles.menu} absolute inset-x-0 top-[calc(100%_+_2px)] z-50 h-[calc(100dvh-100%_-_2px)] overflow-y-auto bg-paper lg:hidden`}
        >
          <div className="flex min-h-full flex-col">
            <ul className="flex flex-col px-5 pt-4">
              {NAV.map((item) => {
                const active = pathname === item.href
                return (
                  <li key={item.href} className="border-b border-ink/15">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-sm py-4 font-display text-3xl font-extrabold uppercase leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50",
                        active ? "text-tomato" : "text-ink",
                      )}
                    >
                      {item.label}
                      <span className="label text-ink/70" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>

            <div className="px-5 pt-4">
              <Link
                href="/wacrm"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-2 rounded-sm font-mono text-xs font-semibold uppercase tracking-[0.1em] text-ink/70 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"
              >
                ← WACRM overview: GBP Agent + WhatsApp Agent
              </Link>
            </div>

            <div className="mt-auto px-5 py-6">
              <Link
                href="/book-a-demo#demo-form"
                onClick={() => setOpen(false)}
                className="btn-primary w-full text-base shadow-[4px_4px_0_var(--ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-tomato/40"
              >
                Book a free demo
                <ArrowUpRight className="size-5" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="mt-3 flex h-11 items-center justify-center rounded-sm border-2 border-ink bg-forest font-sans text-sm font-bold text-paper transition-colors hover:bg-forest-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/50"
              >
                Sign in
              </Link>
              <a
                href={`tel:${siteConfig.phoneLink}`}
                className="mt-4 flex items-center justify-center gap-2 rounded-sm py-2 font-mono text-xs uppercase tracking-widest text-ink/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"
              >
                <Phone className="size-3.5" aria-hidden="true" />
                Or call {siteConfig.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
