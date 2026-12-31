import Link from "next/link"
import { ArrowDownRight, ArrowUpRight, CalendarCheck, Inbox } from "lucide-react"
import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { DraftReveal } from "./draft-reveal"

const focusOnPaper = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"

export function WhyBothSection() {
  return (
    <section
      id="why-both"
      aria-labelledby="why-title"
      className="scroll-mt-20 border-b-2 border-ink bg-paper-light py-16 sm:py-24 lg:scroll-mt-28"
    >
      <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-14">
        <DraftReveal className="lg:sticky lg:top-32">
          <Eyebrow>Why two agents</Eyebrow>
          <h2
            id="why-title"
            className="mt-4 text-balance font-display text-[clamp(2.5rem,4.8vw,4.1rem)] font-extrabold uppercase leading-[0.92] text-ink"
          >
            Found is half the job. <span className="text-forest">Booked is the other.</span>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-muted-foreground">
            Most shops don&apos;t lose customers at the counter. They lose them in the gap between a Google search and
            a reply on WhatsApp. That&apos;s the gap WACRM closes, with one agent at each end.
          </p>
          <Link
            href="/wacrm-draft/gbp-agent"
            className={cn(
              "mt-6 inline-flex items-center gap-2 font-sans text-sm font-bold text-ink transition-colors hover:text-tomato",
              focusOnPaper,
            )}
          >
            Meet the GBP Agent
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </DraftReveal>

        <DraftReveal delay={0.08}>
          <div className="border-2 border-ink bg-paper shadow-[8px_8px_0_var(--forest)]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-2 border-ink px-5 py-3.5 sm:px-6">
              <p className="label text-tomato">Counter ledger</p>
              <p className="label text-ink/65">What happens to one lead</p>
            </div>
            <ol>
              <li className="grid gap-3 border-b border-ink/20 px-5 py-5 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-start sm:gap-5 sm:px-6">
                <span className="font-mono text-[0.682rem] font-semibold uppercase leading-relaxed tracking-[0.12em] text-ink/70">
                  Only WhatsApp automation
                </span>
                <div>
                  <h3 className="font-display text-2xl font-extrabold uppercase leading-none text-ink">
                    A quiet inbox.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    The agent replies fast and books the leads you already have. But if nobody nearby finds you on
                    Google, there are few new customers to message.
                  </p>
                </div>
                <span className="inline-flex w-fit items-center gap-1.5 border border-ink/25 px-2 py-1 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-ink/70">
                  <Inbox className="size-3.5" aria-hidden="true" />
                  Quiet
                </span>
              </li>
              <li className="grid gap-3 border-b-2 border-ink px-5 py-5 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-start sm:gap-5 sm:px-6">
                <span className="font-mono text-[0.682rem] font-semibold uppercase leading-relaxed tracking-[0.12em] text-ink/70">
                  Only Google ranking
                </span>
                <div>
                  <h3 className="font-display text-2xl font-extrabold uppercase leading-none text-ink">
                    Leads that leak.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    People find you and send a message. With nobody free to answer quickly, they book the shop down
                    the road instead.
                  </p>
                </div>
                <span className="inline-flex w-fit items-center gap-1.5 border border-tomato px-2 py-1 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-tomato">
                  <ArrowDownRight className="size-3.5" aria-hidden="true" />
                  Leaks
                </span>
              </li>
              <li className="grid gap-3 bg-forest px-5 py-5 text-paper sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-start sm:gap-5 sm:px-6">
                <span className="font-mono text-[0.682rem] font-semibold uppercase leading-relaxed tracking-[0.12em] text-marigold">
                  GBP Agent + WhatsApp Agent
                </span>
                <div>
                  <h3 className="font-display text-2xl font-extrabold uppercase leading-none text-paper">
                    Found, answered, booked.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-paper/80">
                    The GBP Agent gets you found. The WhatsApp Agent replies, qualifies and books the visit. Nothing sits in
                    the middle.
                  </p>
                </div>
                <span className="inline-flex w-fit -rotate-2 items-center gap-1.5 border-2 border-marigold px-2.5 py-1 font-mono text-[0.704rem] font-semibold uppercase tracking-[0.12em] text-marigold">
                  <CalendarCheck className="size-3.5" aria-hidden="true" />
                  Booked
                </span>
              </li>
            </ol>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Want campaigns that bring regulars back? That is a third agent.{" "}
            <Link
              href="/wacrm-draft/whatsapp-marketing-agent"
              className={cn(
                "font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:text-tomato hover:decoration-tomato",
                focusOnPaper,
              )}
            >
              Meet the WhatsApp Marketing Agent →
            </Link>
          </p>
        </DraftReveal>
      </Container>
    </section>
  )
}
