import Link from "next/link"
import { ArrowUpRight, Check } from "lucide-react"
import { DemoButton } from "@/marketing/components/shared/demo-button"
import { Container } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { MarketingHeroArt } from "./marketing-hero-art"

const focusOnForest = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"

export function MarketingHero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden border-b-2 border-ink bg-forest text-paper">
      <div className="pointer-events-none absolute inset-0 ledger-dots opacity-[0.13]" aria-hidden="true" />
      <Container className="relative grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:py-24">
        <div>
          <p className="inline-block -rotate-[1.5deg] border-2 border-marigold px-3 py-1.5 font-mono text-[0.816rem] font-bold uppercase tracking-[0.12em] text-marigold sm:text-xs">
            Agent 03 · WhatsApp Marketing Agent
          </p>
          <h1
            id="hero-title"
            className="mt-7 font-display text-[clamp(2.9rem,7.2vw,6rem)] font-extrabold uppercase leading-[0.88] text-paper"
          >
            Campaigns out.
            <br />
            <span className="text-marigold">Regulars back.</span>
          </h1>
          <p className="mt-8 max-w-xl border-l-[3px] border-paper/30 pl-5 text-lg leading-relaxed text-paper/80">
            The WhatsApp Marketing Agent does the campaign work you never get round to. It finds the occasion, writes the
            offer, picks the right customers and sends it on WhatsApp — after you approve. Replies land in your WACRM
            inbox.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-5">
            <DemoButton
              size="lg"
              label="Book a Free Demo"
              className="shadow-[4px_4px_0_var(--marigold)] hover:shadow-[5px_5px_0_var(--marigold)]"
            />
            <Link
              href="/whatsapp-marketing-agent/example"
              className={cn(
                "inline-flex items-center gap-2 border-b-2 border-paper pb-1 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-paper transition-colors hover:border-marigold hover:text-marigold",
                focusOnForest,
              )}
            >
              See an example campaign
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-7 flex items-center gap-2.5 text-sm text-paper/75">
            <span className="flex size-5 items-center justify-center bg-tomato text-paper-light" aria-hidden="true">
              <Check className="size-3.5" />
            </span>
            Free 20-minute demo. No obligation.
          </p>
        </div>

        <MarketingHeroArt />
      </Container>
    </section>
  )
}
