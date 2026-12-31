import Link from "next/link"
import { Mail, MapPin, Phone } from "lucide-react"
import { legalNav, siteConfig, whatsappUrl } from "@/marketing/config/site"
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/marketing/components/layout/brand-icons"
import { DraftBrand } from "./draft-brand"

const draftLinks = [
  { label: "WACRM overview", href: "/wacrm-draft" },
  { label: "GBP Agent", href: "/wacrm-draft/gbp-agent" },
  { label: "WhatsApp Agent", href: "/wacrm-draft/wa-agent" },
  { label: "WhatsApp Marketing Agent", href: "/wacrm-draft/whatsapp-marketing-agent" },
  { label: "How it works", href: "/wacrm-draft/how-it-works" },
  { label: "Pricing", href: "/wacrm-draft/pricing" },
  { label: "FAQ", href: "/wacrm-draft/faq" },
  { label: "Book a free demo", href: "/book-a-demo#demo-form" },
]

const siteLinks = [
  { label: "Urban Growlyst home", href: "/" },
  { label: "How it works", href: "/how-it-works" },
  { label: "AI review tool", href: "/ai-review-tool" },
  { label: "Loyalty program", href: "/loyalty-program" },
  { label: "Pricing", href: "/pricing" },
  { label: "Use cases", href: "/use-cases" },
]

const socials = [
  { label: "Instagram", href: siteConfig.socials.instagram, Icon: InstagramIcon },
  { label: "Facebook", href: siteConfig.socials.facebook, Icon: FacebookIcon },
]

const focusRing =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold focus-visible:ring-offset-2 focus-visible:ring-offset-forest"
const footerLink = `${focusRing} text-paper/80 transition-colors hover:text-paper`

export function DraftFooter() {
  return (
    <footer className="border-t-2 border-ink bg-forest pb-10 text-paper">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <div className="flex flex-col gap-5 border-b border-paper/20 py-10 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-xl font-display text-4xl font-extrabold uppercase leading-[0.9] text-paper sm:text-5xl">
            Found on Google.
            <br />
            <span className="text-marigold">Booked on WhatsApp.</span>
          </p>
          <span className="stamp w-fit text-marigold">WACRM · Draft preview</span>
        </div>

        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.95fr_1fr_1.05fr]">
          <div className="flex flex-col gap-5">
            <DraftBrand variant="light" />
            <p className="max-w-xs text-sm leading-relaxed text-paper/75">
              Three AI agents for local shops: one gets you found on Google, one replies, qualifies and books your
              WhatsApp leads, and one brings regulars back with campaigns.
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-paper/75">
              WACRM is the WhatsApp-first CRM from Urban Growlyst, built for cafés, salons, gyms, clinics, restaurants
              and neighbourhood shops.
            </p>
            <Link
              href="/wacrm-draft/whatsapp-marketing-agent"
              className={`inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-marigold transition-colors hover:text-paper ${focusRing}`}
            >
              Need campaigns too? Meet the WhatsApp Marketing Agent →
            </Link>
            <ul className="flex gap-2" aria-label="Social media">
              {socials.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className={`flex size-9 items-center justify-center border border-paper/30 text-paper transition-colors hover:border-marigold hover:bg-marigold hover:text-forest ${focusRing}`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="label text-marigold">This draft</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-1">
              {draftLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={footerLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="label text-marigold">Urban Growlyst</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-1">
              {siteLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={footerLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="label text-marigold">Talk to us</h2>
            <ul className="mt-4 flex flex-col gap-3 text-sm">
              <li>
                <a href={`tel:${siteConfig.phoneLink}`} className={`inline-flex items-center gap-2.5 text-paper/85 hover:text-paper ${focusRing}`}>
                  <Phone className="size-4 text-marigold" aria-hidden="true" />
                  {siteConfig.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2.5 text-paper/85 hover:text-paper ${focusRing}`}
                >
                  <WhatsAppIcon className="size-4 text-marigold" aria-hidden="true" />
                  WhatsApp
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteConfig.email}`}
                  className={`inline-flex items-center gap-2.5 break-all text-paper/85 hover:text-paper ${focusRing}`}
                >
                  <Mail className="size-4 shrink-0 text-marigold" aria-hidden="true" />
                  {siteConfig.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-paper/85">
                <MapPin className="size-4 shrink-0 text-marigold" aria-hidden="true" />
                {siteConfig.city}
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-paper/20 py-5 text-xs text-paper/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. Draft preview for review, not live yet.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/login"
              className={`font-mono uppercase tracking-[0.12em] text-marigold transition-colors hover:text-paper ${focusRing}`}
            >
              Sign in
            </Link>
            {legalNav.map((item) => (
              <Link key={item.href} href={item.href} className={`font-mono uppercase tracking-[0.12em] ${footerLink}`}>
                {item.label}
              </Link>
            ))}
            <p className="font-mono uppercase tracking-[0.12em]">Made in Mumbai</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
