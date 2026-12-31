import Link from "next/link"
import { ArrowUpRight, MapPin, Megaphone, MessageCircle } from "lucide-react"
import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { MarketingReveal } from "./marketing-reveal"

const focusOnPaper = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"
const focusOnForest = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"

const roles = [
  {
    num: "01",
    name: "GBP Agent",
    role: "Gets you found on Google.",
    text: "Keeps your listing complete, collects fresh reviews and posts updates so nearby searchers pick you.",
    href: "/wacrm-draft/gbp-agent",
    linkLabel: "See the GBP Agent",
    Icon: MapPin,
    current: false,
  },
  {
    num: "02",
    name: "WhatsApp Agent",
    role: "Answers, qualifies and books.",
    text: "Replies to new leads on WhatsApp straight away and saves each booking to your WACRM pipeline.",
    href: "/wacrm-draft/wa-agent",
    linkLabel: "See the WhatsApp Agent",
    Icon: MessageCircle,
    current: false,
  },
  {
    num: "03",
    name: "WhatsApp Marketing Agent",
    role: "Brings regulars back.",
    text: "Finds the occasion, writes the offer and sends the campaign. You approve it first; replies land in your inbox.",
    href: "/wa-marketing-agent-draft/pricing",
    linkLabel: "See the plan",
    Icon: Megaphone,
    current: true,
  },
]

export function WhereItFitsSection() {
  return (
    <section
      id="where-it-fits"
      aria-labelledby="where-title"
      className="relative scroll-mt-20 overflow-hidden border-b-2 border-ink bg-forest py-16 text-paper sm:py-24 lg:scroll-mt-28"
    >
      <div className="pointer-events-none absolute inset-0 ledger-dots opacity-[0.1]" aria-hidden="true" />
      <Container className="relative">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <MarketingReveal className="max-w-2xl">
            <Eyebrow tone="light">Where it fits</Eyebrow>
            <h1
              id="where-title"
              className="mt-4 font-display text-[clamp(2.5rem,5vw,4.2rem)] font-extrabold uppercase leading-[0.92] text-paper"
            >
              One counter.
              <br />
              <span className="text-marigold">Three jobs.</span>
            </h1>
          </MarketingReveal>
          <MarketingReveal delay={0.06} className="max-w-sm sm:pb-1.5">
            <p className="leading-relaxed text-paper/80">
              The WhatsApp Marketing Agent brings regulars back. It sits beside the GBP Agent, which gets you found on
              Google, and the WhatsApp Agent, which answers and books. Run all three together, or pair it with the
              WhatsApp Agent.
            </p>
          </MarketingReveal>
        </div>

        <ol className="mt-10 grid gap-4 md:mt-12 md:grid-cols-3 lg:gap-5">
          {roles.map((role, index) => {
            const Icon = role.Icon
            return (
              <li key={role.num} className="h-full">
                <MarketingReveal delay={index * 0.07} className="h-full">
                  <article
                    className={cn(
                      "flex h-full flex-col border-2 p-4 sm:p-5 lg:p-6",
                      role.current
                        ? "border-marigold bg-paper-light text-ink shadow-[6px_6px_0_var(--marigold)] lg:shadow-[7px_7px_0_var(--marigold)]"
                        : "border-paper/25 bg-forest-deep/70 text-paper",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center border-2",
                          role.current
                            ? "border-ink bg-marigold text-ink"
                            : "border-paper/25 bg-forest text-marigold",
                        )}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[0.682rem] font-semibold uppercase tracking-[0.14em]",
                          role.current ? "text-tomato" : "text-paper/65",
                        )}
                      >
                        {role.num}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <h2
                        className={cn(
                          "font-display text-2xl font-extrabold uppercase leading-none lg:text-[1.7rem]",
                          role.current ? "text-ink" : "text-paper",
                        )}
                      >
                        {role.name}
                      </h2>
                      {role.current && (
                        <span className="inline-flex items-center border-2 border-ink bg-marigold px-2 py-0.5 font-mono text-[0.572rem] font-semibold uppercase tracking-[0.12em] text-ink">
                          This agent
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        "mt-2 text-sm font-bold leading-snug",
                        role.current ? "text-forest" : "text-marigold",
                      )}
                    >
                      {role.role}
                    </p>
                    <p
                      className={cn(
                        "mt-2.5 flex-1 text-sm leading-relaxed",
                        role.current ? "text-ink/75" : "text-paper/75",
                      )}
                    >
                      {role.text}
                    </p>
                    <Link
                      href={role.href}
                      className={cn(
                        "mt-5 inline-flex w-fit items-center gap-1.5 border-b-2 pb-1 font-mono text-[0.682rem] font-semibold uppercase tracking-[0.1em] transition-colors",
                        role.current
                          ? "border-forest/40 text-forest hover:border-tomato hover:text-tomato"
                          : "border-marigold/60 text-marigold hover:border-paper hover:text-paper",
                        role.current ? focusOnPaper : focusOnForest,
                      )}
                    >
                      {role.linkLabel}
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                </MarketingReveal>
              </li>
            )
          })}
        </ol>

        <p className="mt-6 text-sm leading-relaxed text-paper/75">
          Compare both plans in the WACRM overview.{" "}
          <Link
            href="/wacrm-draft"
            className={cn(
              "font-semibold text-marigold underline decoration-marigold/50 underline-offset-4 transition-colors hover:decoration-marigold",
              focusOnForest,
            )}
          >
            See the WACRM overview →
          </Link>
        </p>
      </Container>
    </section>
  )
}
