import { Phone } from "lucide-react"
import { WhatsAppIcon } from "@/marketing/components/layout/brand-icons"
import { DemoButton } from "@/marketing/components/shared/demo-button"
import { siteConfig, whatsappUrl } from "@/marketing/config/site"
import { MarketingReveal } from "./marketing-reveal"

export function MarketingCta() {
  return (
    <section aria-labelledby="cta-title" className="border-b-2 border-ink bg-paper px-5 py-16 sm:px-8 sm:py-24">
      <MarketingReveal>
        <div className="relative mx-auto max-w-[1180px] overflow-hidden border-2 border-ink bg-tomato text-paper-light shadow-[9px_9px_0_var(--ink)]">
          <div className="pointer-events-none absolute inset-0 ledger-dots opacity-[0.12]" aria-hidden="true" />
          <div className="relative grid gap-8 px-6 py-12 sm:px-10 sm:py-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="label text-paper-light/90">Free 20-minute demo</p>
              <h2
                id="cta-title"
                className="display-tight mt-4 max-w-2xl text-balance text-[clamp(2.6rem,5.5vw,4.5rem)]"
              >
                Your regulars are one message away.
              </h2>
            </div>
            <div className="flex flex-col items-start gap-5 lg:pl-6">
              <p className="max-w-md text-pretty leading-relaxed text-paper-light/90">
                See the WhatsApp Marketing Agent on your own shop. We will draft a sample campaign in your voice and show
                you where the replies land. No tech skills needed. No obligation.
              </p>
              <DemoButton variant="light" size="lg" label="Book a Free Demo" />
              <p className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[0.816rem] uppercase tracking-[0.1em] text-paper-light">
                <a
                  href={`tel:${siteConfig.phoneLink}`}
                  className="inline-flex items-center gap-2 underline-offset-4 transition-opacity hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper-light"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  {siteConfig.phoneDisplay}
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 underline-offset-4 transition-opacity hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper-light"
                >
                  <WhatsAppIcon className="size-4" aria-hidden="true" />
                  WhatsApp
                </a>
              </p>
            </div>
          </div>
        </div>
      </MarketingReveal>
    </section>
  )
}
