import Link from "next/link"
import {
  ArrowUpRight,
  BellRing,
  CalendarHeart,
  Check,
  Images,
  Megaphone,
  MessagesSquare,
  PenLine,
  Users,
} from "lucide-react"
import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { DraftMarketingArt } from "./draft-marketing-art"
import { DraftReveal } from "./draft-reveal"

const focusOnForest = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"

const capabilities = [
  {
    icon: CalendarHeart,
    title: "Finds the occasion",
    text: "Festivals, long weekends, slow weekdays, or regulars who haven't visited in a while. The agent looks for a real reason to message, so you are not sending the same offer every week.",
  },
  {
    icon: PenLine,
    title: "Writes the campaign",
    text: "A ready-to-send offer in your voice, built from what you sell, your prices and the offers you are happy to run. You read every word before it goes out.",
  },
  {
    icon: Users,
    title: "Picks the right customers",
    text: "Regulars, lapsed customers, or a list you upload. It uses the tags and details already in WACRM to decide who gets which campaign.",
  },
  {
    icon: Images,
    title: "Sends offers and brochures",
    text: "Offers, festival messages, new menus and brochures go out as Meta-approved WhatsApp templates, with images, PDFs and each customer's name filled in.",
  },
  {
    icon: BellRing,
    title: "Sends reminders and follow-ups",
    text: "A reminder before a booking, a thank-you after, and a gentle nudge when an offer goes quiet. Set it up once and it runs on its own.",
  },
  {
    icon: MessagesSquare,
    title: "Tracks it and hands over",
    text: "See who got it, who read it and who replied. Every reply lands in your WACRM inbox, where the WhatsApp Agent or your team takes over with the full history.",
  },
]

export function WhatsAppMarketingAgentSection() {
  return (
    <>
      <section
        id="whatsapp-marketing-agent"
        aria-labelledby="wa-marketing-title"
        className="relative scroll-mt-20 overflow-hidden border-b-2 border-ink bg-forest py-16 text-paper sm:py-24 lg:scroll-mt-28"
      >
        <div className="pointer-events-none absolute inset-0 ledger-dots opacity-[0.13]" aria-hidden="true" />
        <Container className="relative grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
          <DraftReveal>
            <p className="inline-flex w-fit -rotate-1 items-center gap-2 border-2 border-ink bg-marigold px-3 py-1.5 font-mono text-[0.715rem] font-semibold uppercase tracking-[0.14em] text-ink shadow-[3px_3px_0_rgba(0,0,0,0.35)]">
              <Megaphone className="size-3.5" aria-hidden="true" />
              Agent 03 · WhatsApp Marketing Agent
            </p>
            <h1
              id="wa-marketing-title"
              className="mt-6 font-display text-[clamp(2.5rem,5vw,4.3rem)] font-extrabold uppercase leading-[0.9] text-paper"
            >
              Campaigns out.
              <br />
              <span className="text-marigold">Regulars back.</span>
            </h1>
            <p className="mt-5 max-w-xl leading-relaxed text-paper/80">
              The WhatsApp Marketing Agent does the campaign work you never get round to. It finds the occasion, writes
              the offer, picks the right customers and sends it on WhatsApp — after you approve. Replies land in your
              WACRM inbox.
            </p>
            <Link
              href="/wa-marketing-agent-draft"
              className={cn(
                "mt-7 inline-flex items-center gap-2 border-b-2 border-paper pb-1 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-paper transition-colors hover:border-marigold hover:text-marigold",
                focusOnForest,
              )}
            >
              Example campaign, pricing and FAQs
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </DraftReveal>

          <DraftReveal delay={0.08}>
            <DraftMarketingArt />
          </DraftReveal>
        </Container>
      </section>

      <section
        id="what-it-does"
        aria-labelledby="what-title"
        className="scroll-mt-20 border-b-2 border-ink bg-paper-light py-16 sm:py-24 lg:scroll-mt-28"
      >
        <Container>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <DraftReveal className="max-w-2xl">
              <Eyebrow>What it does</Eyebrow>
              <h2
                id="what-title"
                className="mt-4 text-balance font-display text-[clamp(2.5rem,4.8vw,4.1rem)] font-extrabold uppercase leading-[0.92] text-ink"
              >
                It runs the campaign. <span className="text-forest">You run the shop.</span>
              </h2>
            </DraftReveal>
            <DraftReveal delay={0.06} className="max-w-sm sm:pb-1.5">
              <p className="leading-relaxed text-muted-foreground">
                Most shops do not skip campaigns because they do not want to. They skip them because there is no time.
                The WhatsApp Marketing Agent takes the whole job, and you approve each message before it goes out.
              </p>
            </DraftReveal>
          </div>

          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-6">
            {capabilities.map((point, index) => {
              const Icon = point.icon
              return (
                <li key={point.title} className="h-full">
                  <DraftReveal delay={(index % 3) * 0.07} className="h-full">
                    <article className="flex h-full flex-col border-2 border-ink bg-paper p-5 shadow-[5px_5px_0_var(--ink)] sm:p-6">
                      <div className="flex items-center justify-between gap-3 border-b-2 border-ink pb-4">
                        <span className="flex size-11 shrink-0 items-center justify-center border-2 border-ink bg-paper-light text-tomato">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-[0.682rem] font-semibold uppercase tracking-[0.14em] text-ink/65">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className="mt-4 font-display text-2xl font-extrabold uppercase leading-none text-ink">
                        {point.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{point.text}</p>
                    </article>
                  </DraftReveal>
                </li>
              )
            })}
          </ul>

          <DraftReveal delay={0.1} className="mt-6">
            <p className="flex items-start gap-2.5 border-t-2 border-ink/15 pt-4 text-sm leading-relaxed text-muted-foreground">
              <Check className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
              <span>
                Campaigns go only to customers who have opted in to your WhatsApp messages, using templates Meta has
                approved. Customers who opt out are skipped.
              </span>
            </p>
          </DraftReveal>
        </Container>
      </section>
    </>
  )
}
