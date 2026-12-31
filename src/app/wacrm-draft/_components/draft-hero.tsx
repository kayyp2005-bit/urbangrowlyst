import Link from "next/link"
import { ArrowDown, Check } from "lucide-react"
import { DemoButton } from "@/marketing/components/shared/demo-button"
import { Container } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { DraftHeroArt } from "./draft-hero-art"

const focusOnForest = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"

export function DraftHero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden border-b-2 border-ink bg-forest text-paper">
      <div className="pointer-events-none absolute inset-0 ledger-dots opacity-[0.13]" aria-hidden="true" />
      <Container className="relative grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10 lg:py-24">
        <div>
          <p className="inline-block -rotate-[1.5deg] border-2 border-marigold px-3 py-1.5 font-mono text-[0.748rem] font-bold uppercase tracking-[0.12em] text-marigold sm:text-xs">
            Meet your three AI agents.
          </p>
          <h1
            id="hero-title"
            className="mt-7 font-display text-[clamp(3.2rem,8.6vw,6.9rem)] font-extrabold uppercase leading-[0.88] text-paper"
          >
            Found on
            <br />
            <span className="text-marigold">Google.</span>
            <br />
            Booked on
            <br />
            <span className="text-marigold">WhatsApp.</span>
          </h1>
          <p className="mt-8 max-w-xl border-l-[3px] border-paper/30 pl-5 text-lg leading-relaxed text-paper/80">
            Three AI agents for your shop. The GBP Agent gets you found on Google. The WhatsApp Agent answers WhatsApp
            leads, qualifies them and books them in. The WhatsApp Marketing Agent brings regulars back. You look after
            the counter.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-5">
            <DemoButton
              size="lg"
              label="Book a Free Demo"
              className="shadow-[4px_4px_0_var(--marigold)] hover:shadow-[5px_5px_0_var(--marigold)]"
            />
            <a
              href="#why-both"
              className={cn(
                "inline-flex items-center gap-2 border-b-2 border-paper pb-1 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-paper transition-colors hover:border-marigold hover:text-marigold",
                focusOnForest,
              )}
            >
              Why two agents
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
          <p className="mt-7 flex items-center gap-2.5 text-sm text-paper/75">
            <span className="flex size-5 items-center justify-center bg-tomato text-paper-light" aria-hidden="true">
              <Check className="size-3.5" />
            </span>
            Free 20-minute demo. No obligation.
          </p>
          <p className="mt-3 text-sm text-paper/75">
            Need campaigns too?{" "}
            <Link
              href="/wacrm-draft/whatsapp-marketing-agent"
              className={cn(
                "font-semibold text-marigold underline decoration-marigold/50 underline-offset-4 transition-colors hover:decoration-marigold",
                focusOnForest,
              )}
            >
              Meet the WhatsApp Marketing Agent →
            </Link>
          </p>
        </div>

        <DraftHeroArt />
      </Container>
    </section>
  )
}
