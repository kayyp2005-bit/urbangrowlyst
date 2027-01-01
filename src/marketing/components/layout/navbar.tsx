"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, ChevronDown, Menu, Phone, X } from "lucide-react"
import { mainNav, productNav, siteConfig } from "@/marketing/config/site"
import { Logo } from "./logo"
import { cn } from "@/marketing/lib/utils"

export function Navbar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [productsOpen, setProductsOpen] = useState(false)
  const [lastPath, setLastPath] = useState(pathname)
  const productsRef = useRef<HTMLLIElement>(null)

  if (pathname !== lastPath) {
    setLastPath(pathname)
    setOpen(false)
    setProductsOpen(false)
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  useEffect(() => {
    if (!productsOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!productsRef.current?.contains(event.target as Node)) {
        setProductsOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProductsOpen(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [productsOpen])

  const productsActive =
    pathname === "/wacrm" ||
    pathname.startsWith("/wacrm/") ||
    pathname === "/whatsapp-marketing-agent" ||
    pathname.startsWith("/whatsapp-marketing-agent/")

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper">
      <div className="hidden border-b border-paper/20 bg-forest text-paper sm:block">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-1.5 sm:px-8">
          <p className="label text-paper/80">Mumbai · For local businesses</p>
          <a
            href={`tel:${siteConfig.phoneLink}`}
            className="label flex items-center gap-1.5 text-paper transition-colors hover:text-marigold"
          >
            <Phone className="size-3" aria-hidden="true" />
            {siteConfig.phoneDisplay}
          </a>
        </div>
      </div>

      <nav aria-label="Main" className="mx-auto flex max-w-[1180px] items-stretch px-5 sm:px-8">
        <div className="flex flex-1 items-center py-2.5">
          <Logo className="shrink-0" />
        </div>

        <ul className="hidden items-stretch gap-4 xl:flex">
          {mainNav.map((item) => {
            const active = pathname === item.href
            return (
              <li key={item.href} className="flex">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "label flex items-center whitespace-nowrap border-b-[3px] pt-1 tracking-[0.06em] transition-colors",
                    active
                      ? "border-tomato text-ink"
                      : "border-transparent text-ink/65 hover:border-ink/20 hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
          <li ref={productsRef} className="relative flex">
            <button
              type="button"
              onClick={() => setProductsOpen((value) => !value)}
              aria-expanded={productsOpen}
              aria-controls="products-menu"
              className={cn(
                "label flex items-center gap-1 whitespace-nowrap border-b-[3px] pt-1 tracking-[0.06em] transition-colors",
                productsActive || productsOpen
                  ? "border-tomato text-ink"
                  : "border-transparent text-ink/65 hover:border-ink/20 hover:text-ink",
              )}
            >
              Products
              <ChevronDown
                className={cn("size-3.5 transition-transform", productsOpen && "rotate-180")}
                aria-hidden="true"
              />
            </button>
            <div
              id="products-menu"
              className={cn(
                "absolute right-0 top-full z-50 w-80 pt-3 transition-all",
                productsOpen ? "visible opacity-100" : "pointer-events-none invisible opacity-0",
              )}
            >
              <div className="border-2 border-ink bg-paper p-2 shadow-[4px_4px_0_var(--ink)]">
                {productNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setProductsOpen(false)}
                    className="block border-b border-ink/10 px-3 py-2.5 last:border-b-0 hover:bg-forest/5"
                  >
                    <span className="flex items-center justify-between gap-3 font-sans text-sm font-bold text-ink">
                      {item.label}
                      <ArrowUpRight className="size-3.5 text-tomato" aria-hidden="true" />
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-ink/65">
                      {item.description}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </li>
        </ul>

        <div className="hidden items-center gap-3 pl-4 xl:flex">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 whitespace-nowrap border-2 border-ink bg-forest px-4 py-2.5 font-sans text-sm font-bold text-paper shadow-[3px_3px_0_var(--ink)] transition-all hover:-translate-y-px hover:bg-forest-deep hover:shadow-[4px_4px_0_var(--ink)]"
          >
            Sign in
          </Link>
          <Link
            href="/book-a-demo#demo-form"
            className="group inline-flex items-center gap-2 whitespace-nowrap border-2 border-ink bg-tomato px-4 py-2.5 font-sans text-sm font-bold text-paper-light shadow-[3px_3px_0_var(--ink)] transition-all hover:-translate-y-px hover:bg-tomato-dark hover:shadow-[4px_4px_0_var(--ink)]"
          >
            Book a demo
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex items-center xl:hidden">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 border-l border-ink/20 px-2 py-4 text-ink"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <span className="label">{open ? "Close" : "Menu"}</span>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-[calc(100%_+_2px)] z-50 h-[calc(100dvh-100%_-_2px)] overflow-y-auto border-t border-ink/15 bg-paper xl:hidden"
          >
            <div className="flex min-h-full flex-col">
              <ul className="flex flex-col px-5 pt-4">
                {[{ label: "Home", href: "/" }, ...mainNav].map((item) => {
                  const active = pathname === item.href
                  return (
                    <li key={item.href} className="border-b border-ink/15">
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between py-4 font-display text-3xl font-extrabold uppercase leading-none",
                          active ? "text-tomato" : "text-ink",
                        )}
                      >
                        {item.label}
                        <span className="label text-ink/65">{active ? "Here" : "→"}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
              <div className="border-b border-ink/15 px-5 py-4">
                <p className="label text-ink/65">Products</p>
                <ul className="mt-3 flex flex-col gap-4">
                  {productNav.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="block font-display text-2xl font-extrabold uppercase leading-none text-ink"
                      >
                        {item.label}
                      </Link>
                      <p className="mt-1 font-sans text-xs text-ink/65">{item.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto px-5 py-6">
                <Link
                  href="/book-a-demo#demo-form"
                  className="btn-primary w-full text-base shadow-[4px_4px_0_var(--ink)]"
                >
                  Book a free demo
                  <ArrowUpRight className="size-5" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="mt-3 flex h-11 items-center justify-center border-2 border-ink bg-forest font-sans text-sm font-bold text-paper transition-colors hover:bg-forest-deep"
                >
                  Sign in
                </Link>
                <a
                  href={`tel:${siteConfig.phoneLink}`}
                  className="mt-4 flex items-center justify-center gap-2 py-2 font-mono text-xs uppercase tracking-widest text-ink/65"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  Or call {siteConfig.phoneDisplay}
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
