import Link from "next/link"
import { ArrowUpRight, ClipboardCheck, LocateFixed, MapPin, Megaphone, Star } from "lucide-react"
import { Container } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { DraftGbpArt } from "./draft-gbp-art"
import { DraftReveal } from "./draft-reveal"

const focusOnPaper = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"

const gbpPoints = [
  {
    icon: ClipboardCheck,
    title: "Listing, set up properly",
    text: "Hours, address, phone, photos, services and categories, complete and consistent.",
  },
  {
    icon: Star,
    title: "Fresh reviews, replied to",
    text: "Happy customers get a simple way to leave an honest Google review. New reviews get a quick reply in your voice.",
  },
  {
    icon: Megaphone,
    title: "Posts that keep you active",
    text: "Offers, new items and holiday timings go up on your profile, so it never looks abandoned.",
  },
  {
    icon: LocateFixed,
    title: "Built to be chosen",
    text: "A complete, active profile with real reviews gives nearby searchers a reason to tap you instead of the shop next door.",
  },
]

export function GbpAgentSection() {
  return (
    <section
      id="gbp-agent"
      aria-labelledby="gbp-title"
      className="relative scroll-mt-20 overflow-hidden border-b-2 border-ink bg-paper py-16 sm:py-24 lg:scroll-mt-28"
    >
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-40" aria-hidden="true" />
      <Container className="relative grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16">
        <DraftReveal>
          <p className="inline-flex w-fit -rotate-1 items-center gap-2 border-2 border-ink bg-marigold px-3 py-1.5 font-mono text-[0.715rem] font-semibold uppercase tracking-[0.14em] text-ink shadow-[3px_3px_0_var(--ink)]">
            <MapPin className="size-3.5" aria-hidden="true" />
            Agent 01 · GBP Agent
          </p>
          <h1
            id="gbp-title"
            className="mt-6 text-balance font-display text-[clamp(2.5rem,5vw,4.1rem)] font-extrabold uppercase leading-[0.92] text-ink"
          >
            Be found by the people <span className="text-tomato">already looking.</span>
          </h1>
          <p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">
            The GBP Agent works on your Google Business Profile, the listing people see when they search for what
            you sell. It keeps your details right, your reviews fresh and your profile active, so you show up
            higher and give nearby searchers a reason to pick you.
          </p>

          <ul className="mt-8 grid gap-x-7 gap-y-6 sm:grid-cols-2">
            {gbpPoints.map((point) => {
              const Icon = point.icon
              return (
                <li key={point.title} className="border-t-2 border-ink/15 pt-4">
                  <h2 className="flex items-center gap-2.5 font-display text-xl font-extrabold uppercase leading-none text-ink">
                    <span className="flex size-7 shrink-0 items-center justify-center border-2 border-ink bg-paper-light text-tomato">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    {point.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{point.text}</p>
                </li>
              )
            })}
          </ul>

          <div className="mt-8 flex flex-col gap-2 border-t border-ink/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">Getting found is step one.</p>
            <Link
              href="/wacrm-draft/wa-agent"
              className={cn(
                "inline-flex w-fit items-center gap-2 font-sans text-sm font-bold text-ink transition-colors hover:text-tomato",
                focusOnPaper,
              )}
            >
              Next: the WhatsApp Agent answers them
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </DraftReveal>

        <DraftReveal delay={0.08}>
          <DraftGbpArt />
        </DraftReveal>
      </Container>
    </section>
  )
}
