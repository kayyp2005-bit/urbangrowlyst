import Link from "next/link"
import { ArrowUpRight, MapPin, Megaphone, MessageCircle } from "lucide-react"
import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { DraftReveal } from "./draft-reveal"

const focusOnPaper = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"
const focusOnForest = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marigold"

const toneStyles = {
  paper: {
    article: "bg-paper-light text-ink shadow-[6px_6px_0_var(--ink)]",
    label: "text-tomato-dark",
    iconBox: "border-ink bg-marigold text-ink",
    heading: "text-ink",
    text: "text-muted-foreground",
    link: "border-ink/40 text-ink hover:border-tomato hover:text-tomato",
    focus: focusOnPaper,
  },
  forest: {
    article: "bg-forest text-paper shadow-[6px_6px_0_var(--marigold)]",
    label: "text-marigold",
    iconBox: "border-marigold/70 bg-forest-deep text-marigold",
    heading: "text-paper",
    text: "text-paper/80",
    link: "border-marigold text-marigold hover:border-paper hover:text-paper",
    focus: focusOnForest,
  },
  marigold: {
    article: "bg-marigold text-ink shadow-[6px_6px_0_var(--forest)]",
    label: "text-forest",
    iconBox: "border-ink bg-paper-light text-tomato",
    heading: "text-ink",
    text: "text-ink/80",
    link: "border-ink/50 text-ink hover:border-forest hover:text-forest",
    focus: focusOnPaper,
  },
} as const

const agents = [
  {
    href: "/wacrm-draft/gbp-agent",
    num: "Agent 01",
    name: "GBP Agent",
    heading: "Be found by the people already looking.",
    text: "Works on your Google Business Profile: keeps your details right, your reviews fresh and your profile active, so nearby searchers pick you.",
    linkLabel: "Meet the GBP Agent",
    Icon: MapPin,
    tone: "paper",
  },
  {
    href: "/wacrm-draft/wa-agent",
    num: "Agent 02",
    name: "WhatsApp Agent",
    heading: "Replies fast. Qualifies. Books them in.",
    text: "Your WhatsApp front desk. It answers new leads the moment they message, asks what they need and offers a time that works, then saves the lead and booking in your WACRM inbox.",
    linkLabel: "Meet the WhatsApp Agent",
    Icon: MessageCircle,
    tone: "forest",
  },
  {
    href: "/wacrm-draft/whatsapp-marketing-agent",
    num: "Agent 03",
    name: "WhatsApp Marketing Agent",
    heading: "Campaigns out. Regulars back.",
    text: "Finds the occasion, writes the offer, picks the right customers and sends the campaign on WhatsApp after you approve. Replies land in the same inbox, where the WhatsApp Agent or your team takes over.",
    linkLabel: "Meet the WhatsApp Marketing Agent",
    Icon: Megaphone,
    tone: "marigold",
  },
] as const

export function OverviewAgents() {
  return (
    <section
      id="agents"
      aria-labelledby="agents-title"
      className="relative overflow-hidden border-b-2 border-ink bg-paper py-16 sm:py-24"
    >
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-40" aria-hidden="true" />
      <Container className="relative">
        <DraftReveal className="max-w-2xl">
          <Eyebrow>The three agents</Eyebrow>
          <h2
            id="agents-title"
            className="mt-4 text-balance font-display text-[clamp(2.5rem,4.8vw,4.1rem)] font-extrabold uppercase leading-[0.92] text-ink"
          >
            Meet the three agents.
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">
            One gets you found on Google. One answers WhatsApp leads, qualifies them and books them in. One brings
            regulars back with campaigns.
          </p>
        </DraftReveal>

        <div className="mt-10 grid gap-6 md:mt-12 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {agents.map((agent, index) => {
            const Icon = agent.Icon
            const tone = toneStyles[agent.tone]
            return (
              <DraftReveal
                key={agent.href}
                delay={index * 0.08}
                className={cn("h-full", index === 2 && "md:col-span-2 lg:col-span-1")}
              >
                <article className={cn("flex h-full flex-col border-2 border-ink p-6 sm:p-8", tone.article)}>
                  <div className="flex items-center justify-between gap-3">
                    <p className={cn("label", tone.label)}>
                      {agent.num} · {agent.name}
                    </p>
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center border-2",
                        tone.iconBox,
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3
                    className={cn(
                      "mt-5 font-display text-[clamp(1.75rem,2.6vw,2.3rem)] font-extrabold uppercase leading-[0.92]",
                      tone.heading,
                    )}
                  >
                    {agent.heading}
                  </h3>
                  <p className={cn("mt-4 flex-1 text-sm leading-relaxed sm:text-base", tone.text)}>
                    {agent.text}
                  </p>
                  <Link
                    href={agent.href}
                    className={cn(
                      "mt-6 inline-flex w-fit items-center gap-2 border-b-2 pb-1 font-mono text-xs font-semibold uppercase tracking-[0.1em] transition-colors",
                      tone.link,
                      tone.focus,
                    )}
                  >
                    {agent.linkLabel}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </article>
              </DraftReveal>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
