import Link from "next/link"
import { Check, MapPin, Megaphone, MessageCircle } from "lucide-react"
import { WhatsAppIcon } from "@/marketing/components/layout/brand-icons"
import { DemoButton } from "@/marketing/components/shared/demo-button"
import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { draftPricing, multiBranchUrl, rupees } from "@/app/_drafts/wacrm-pricing"
import { MarketingReveal } from "./marketing-reveal"

const focusOnPaper = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"

const plans = [
  {
    id: "all-three",
    eyebrow: "Agents 01 + 02 + 03",
    name: "All Three",
    blurb: "Found. Booked. Brought back.",
    terms: [
      { label: "3 months", value: rupees(draftPricing.allThree.threeMonths) },
      { label: "6 months", value: rupees(draftPricing.allThree.sixMonths) },
    ],
    includesLabel: "All 3 agents included",
    agents: [
      { icon: MapPin, name: "GBP Agent", role: "Gets you found on Google." },
      { icon: MessageCircle, name: "WhatsApp Agent", role: "Answers, qualifies and books." },
      { icon: Megaphone, name: "WhatsApp Marketing Agent", role: "Brings regulars back with campaigns." },
    ],
    featured: true,
    aside: null,
  },
  {
    id: "wa-agent-and-marketing",
    eyebrow: "Agents 02 + 03",
    name: "WhatsApp Agent + WhatsApp Marketing Agent",
    blurb: "Answers. Books. Brings back.",
    terms: [
      { label: "3 months", value: rupees(draftPricing.waAgentAndMarketing.threeMonths) },
      { label: "6 months", value: rupees(draftPricing.waAgentAndMarketing.sixMonths) },
    ],
    includesLabel: "2 agents included",
    agents: [
      { icon: MessageCircle, name: "WhatsApp Agent", role: "Answers, qualifies and books." },
      { icon: Megaphone, name: "WhatsApp Marketing Agent", role: "Brings regulars back with campaigns." },
    ],
    featured: false,
    aside: "Also need Google? All Three adds the GBP Agent.",
  },
]

const planFeatures = [
  "Finds the occasion and drafts each campaign",
  "Offers, festival messages and brochures on WhatsApp",
  "Audience picked by tags, last visit or your own list",
  "Meta-approved templates with images and names",
  "Booking reminders and follow-ups",
  "Delivery, read and reply tracking",
  "Replies land in your WACRM inbox",
  "Set up for you",
]

export function PricingSection() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className="scroll-mt-20 border-b-2 border-ink bg-paper-deep py-16 sm:py-24 lg:scroll-mt-28"
    >
      <Container>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <MarketingReveal className="max-w-2xl">
            <Eyebrow>Pricing</Eyebrow>
            <h1
              id="pricing-title"
              className="mt-4 font-display text-[clamp(2.5rem,5vw,4.2rem)] font-extrabold uppercase leading-[0.92] text-ink"
            >
              Three agents.
              <br />
              Two plans.
              <br />
              <span className="text-forest">Priced by term.</span>
            </h1>
          </MarketingReveal>
          <MarketingReveal delay={0.06} className="max-w-sm sm:pb-1.5">
            <p className="leading-relaxed text-muted-foreground">
              The WhatsApp Marketing Agent comes with the WhatsApp Agent in one plan, or with both the GBP Agent and the WhatsApp Agent
              in All Three. Prices are for the full term, per shop, and everything is set up for you.
            </p>
          </MarketingReveal>
        </div>

        <div className="mt-10 grid gap-6 md:mt-12 md:grid-cols-2 lg:gap-8">
          {plans.map((plan, index) => {
            const featured = plan.featured
            return (
              <MarketingReveal key={plan.id} delay={index * 0.08} className="h-full">
                <article
                  className={cn(
                    "relative flex h-full flex-col border-2 border-ink p-6 sm:p-8",
                    featured
                      ? "bg-forest text-paper shadow-[8px_8px_0_var(--marigold)]"
                      : "bg-paper-light text-ink shadow-[6px_6px_0_var(--ink)]",
                  )}
                >
                  {featured && (
                    <span className="stamp absolute -top-3 right-5 border-marigold bg-paper-light text-tomato sm:right-7">
                      Recommended
                    </span>
                  )}
                  <p className={cn("label", featured ? "text-marigold" : "text-tomato-dark")}>{plan.eyebrow}</p>
                  <h2 className="mt-3 font-display text-[clamp(2.05rem,4.2vw,3rem)] font-extrabold uppercase leading-[0.9]">
                    {plan.name}
                  </h2>
                  <p
                    className={cn(
                      "mt-4 text-sm leading-relaxed sm:text-base",
                      featured ? "text-paper/80" : "text-muted-foreground",
                    )}
                  >
                    {plan.blurb}
                  </p>

                  <dl className={cn("mt-6 border-t-2", featured ? "border-paper/30" : "border-ink/20")}>
                    {plan.terms.map((term) => (
                      <div
                        key={term.label}
                        className={cn(
                          "flex items-baseline justify-between gap-4 border-b-2 py-3.5",
                          featured ? "border-paper/15" : "border-ink/10",
                        )}
                      >
                        <dt
                          className={cn(
                            "font-mono text-xs uppercase tracking-[0.12em]",
                            featured ? "text-paper/75" : "text-ink/65",
                          )}
                        >
                          {term.label}
                        </dt>
                        <dd className="font-display text-[clamp(2rem,5vw,2.75rem)] font-extrabold leading-none">
                          {term.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p
                    className={cn(
                      "mt-3 font-mono text-[0.682rem] uppercase tracking-[0.12em]",
                      featured ? "text-paper/70" : "text-ink/60",
                    )}
                  >
                    Per shop · full term · GST and WhatsApp message charges extra
                  </p>

                  <p className={cn("label mt-6", featured ? "text-paper/75" : "text-ink/65")}>
                    {plan.includesLabel}
                  </p>
                  <ul className="mt-2 flex flex-1 flex-col">
                    {plan.agents.map((agent) => {
                      const Icon = agent.icon
                      return (
                        <li
                          key={agent.name}
                          className={cn(
                            "flex items-start gap-3 border-b py-3.5 last:border-b-0",
                            featured ? "border-paper/15" : "border-ink/10",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center border-2",
                              featured
                                ? "border-paper/25 bg-forest-deep text-marigold"
                                : "border-ink bg-paper text-tomato",
                            )}
                          >
                            <Icon className="size-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "font-display text-xl font-extrabold uppercase leading-none",
                                featured ? "text-paper" : "text-ink",
                              )}
                            >
                              {agent.name}
                            </p>
                            <p
                              className={cn(
                                "mt-1.5 text-sm leading-snug",
                                featured ? "text-paper/80" : "text-muted-foreground",
                              )}
                            >
                              {agent.role}
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>

                  {plan.aside && (
                    <p
                      className={cn(
                        "mt-4 border-t-2 pt-4 text-sm leading-relaxed",
                        featured ? "border-paper/15 text-paper/80" : "border-ink/10 text-muted-foreground",
                      )}
                    >
                      {plan.aside}
                    </p>
                  )}

                  <div className="mt-6">
                    <DemoButton
                      variant={featured ? "light" : "primary"}
                      label="Book a free demo"
                      className="w-full"
                    />
                  </div>
                </article>
              </MarketingReveal>
            )
          })}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <MarketingReveal delay={0.08} className="h-full">
            <div className="h-full border-2 border-ink bg-paper-light p-6 text-ink shadow-[6px_6px_0_var(--forest)] sm:p-7">
              <p className="label text-tomato-dark">WhatsApp Marketing Agent · included</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">
                What you get
              </h2>
              <ul className="mt-4 flex flex-col">
                {planFeatures.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 border-b border-ink/10 py-2.5 text-sm leading-snug text-ink/85 last:border-b-0"
                  >
                    <Check className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </MarketingReveal>

          <MarketingReveal delay={0.14} className="h-full">
            <div className="flex h-full flex-col border-2 border-ink bg-paper p-5 text-ink sm:p-6">
              <p className="label text-ink/65">2+ shops · agencies</p>
              <h2 className="mt-2.5 font-display text-2xl font-extrabold uppercase leading-none sm:text-3xl">
                Running more than one shop?
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                Each branch gets its own agent, inbox and reports, on one bill. Ask us for a multi-branch price.
              </p>
              <a
                href={multiBranchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-sm border-2 border-ink bg-paper-light px-4 py-3 font-sans text-sm font-bold leading-none text-ink shadow-[3px_3px_0_var(--ink)] transition-all duration-150 hover:-translate-y-px hover:bg-paper-deep hover:shadow-[4px_4px_0_var(--ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-forest/30 motion-reduce:transition-none"
              >
                <WhatsAppIcon className="size-4" aria-hidden="true" />
                Ask about multi-branch
              </a>
            </div>
          </MarketingReveal>
        </div>

        <p className="mt-6 text-center text-sm leading-relaxed text-muted-foreground">
          Want the whole picture?{" "}
          <Link
            href="/wacrm-draft"
            className={cn(
              "font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:text-tomato hover:decoration-tomato",
              focusOnPaper,
            )}
          >
            See the WACRM overview →
          </Link>
        </p>

        <p className="mt-4 text-center font-mono text-[0.682rem] uppercase leading-relaxed tracking-[0.1em] text-ink/70">
          Prices shown for the full term · per shop · Draft pricing for review · exclusive of GST. WhatsApp message
          charges, if any, are extra.
        </p>
      </Container>
    </section>
  )
}
