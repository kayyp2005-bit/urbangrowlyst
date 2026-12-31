import Link from "next/link"
import { ArrowUpRight, CalendarCheck, MessageCircle, UserCheck, Zap } from "lucide-react"
import { Container } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { DraftReveal } from "./draft-reveal"
import { DraftWaArt } from "./draft-wa-art"

const focusOnForest = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"

const waPoints = [
  {
    icon: Zap,
    title: "Replies straight away",
    text: "No hold music, no missed messages. Timings, prices, location and availability get answered as soon as they ask.",
  },
  {
    icon: CalendarCheck,
    title: "Qualifies, then books",
    text: "It asks what they need, when and for how many, offers a time that works and saves the booking and lead details in your WACRM pipeline.",
  },
  {
    icon: UserCheck,
    title: "Hands over when needed",
    text: "If a question needs a person, the agent flags the chat and passes it to you with the full history.",
  },
]

export function WaAgentSection() {
  return (
    <section
      id="wa-agent"
      aria-labelledby="wa-title"
      className="relative scroll-mt-20 overflow-hidden border-b-2 border-ink bg-forest py-16 text-paper sm:py-24 lg:scroll-mt-28"
    >
      <div className="pointer-events-none absolute inset-0 ledger-dots opacity-[0.1]" aria-hidden="true" />
      <Container className="relative grid items-center gap-14 lg:grid-cols-[0.96fr_1.04fr] lg:gap-16">
        <DraftReveal className="order-2 lg:order-1">
          <DraftWaArt />
        </DraftReveal>

        <DraftReveal delay={0.08} className="order-1 lg:order-2">
          <p className="inline-flex w-fit -rotate-1 items-center gap-2 border-2 border-ink bg-marigold px-3 py-1.5 font-mono text-[0.715rem] font-semibold uppercase tracking-[0.14em] text-ink shadow-[3px_3px_0_rgba(0,0,0,0.35)]">
            <MessageCircle className="size-3.5" aria-hidden="true" />
            Agent 02 · WhatsApp Agent
          </p>
          <h1
            id="wa-title"
            className="mt-6 font-display text-[clamp(2.5rem,5vw,4.3rem)] font-extrabold uppercase leading-[0.9] text-paper"
          >
            Replies fast.
            <br />
            Qualifies.
            <br />
            <span className="text-marigold">Books them in.</span>
          </h1>
          <p className="mt-5 max-w-xl leading-relaxed text-paper/80">
            The WhatsApp Agent is your WhatsApp front desk. It answers new leads the moment they message, asks what they
            need and offers a time that works. The lead and booking land in your WACRM inbox, ready for you.
          </p>

          <ul className="mt-8 border-t border-paper/20">
            {waPoints.map((point) => {
              const Icon = point.icon
              return (
                <li
                  key={point.title}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 border-b border-paper/15 py-4"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center border-2 border-marigold/70 bg-forest-deep text-marigold">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-extrabold uppercase leading-none text-paper">
                      {point.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-paper/75">{point.text}</p>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="mt-7 border-2 border-marigold/60 bg-forest-deep p-4 sm:p-5">
            <p className="label text-marigold">Agent 03 · WhatsApp Marketing Agent</p>
            <h2 className="mt-2.5 font-display text-2xl font-extrabold uppercase leading-none text-paper">
              Want regulars back too?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-paper/80">
              The WhatsApp Marketing Agent finds the occasion, drafts the offer and sends the campaign. Replies land in
              the same inbox, where the WhatsApp Agent or your team takes over.
            </p>
            <Link
              href="/wacrm-draft/whatsapp-marketing-agent"
              className={cn(
                "mt-4 inline-flex items-center gap-2 border-b-2 border-marigold pb-1 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-marigold transition-colors hover:border-paper hover:text-paper",
                focusOnForest,
              )}
            >
              Meet the WhatsApp Marketing Agent
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <Link
            href="/wacrm-draft/how-it-works"
            className={cn(
              "mt-7 inline-flex items-center gap-2 border-b-2 border-paper pb-1 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-paper transition-colors hover:border-marigold hover:text-marigold",
              focusOnForest,
            )}
          >
            See the handoff in four steps
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </DraftReveal>
      </Container>
    </section>
  )
}
