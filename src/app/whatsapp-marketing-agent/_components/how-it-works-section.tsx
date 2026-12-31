import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { MarketingReveal } from "./marketing-reveal"

const steps = [
  {
    num: "01",
    title: "We set it up",
    owner: "Done for you",
    chipClass: "bg-paper-deep text-ink",
    text: "Tell us what you sell, your prices, your busy days and the offers you are happy to run. We set up the agent around your shop and prepare your WhatsApp templates, so there is nothing for you to build.",
  },
  {
    num: "02",
    title: "It finds the moment",
    owner: "WhatsApp Marketing Agent",
    chipClass: "bg-marigold text-ink",
    text: "A festival is coming, a long weekend is near, or regulars have not been in for a while. The agent picks a reason to message and drafts the campaign in your voice.",
  },
  {
    num: "03",
    title: "You approve the send",
    owner: "You",
    chipClass: "bg-tomato text-paper-light",
    text: "Check the offer, the message and who gets it. Edit a word or a price if you like. Nothing goes out until you approve it.",
  },
  {
    num: "04",
    title: "Replies come back to you",
    owner: "Your WACRM inbox",
    chipClass: "bg-forest text-paper",
    text: "Customers reply and the chat lands in your WACRM inbox, marked with the campaign. The WhatsApp Agent can answer and book them, or your team takes over with the full history.",
  },
]

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-20 border-b-2 border-ink bg-paper-light py-16 sm:py-24 lg:scroll-mt-28"
    >
      <Container>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <MarketingReveal className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h1
              id="how-title"
              className="mt-4 font-display text-[clamp(2.5rem,5vw,4.2rem)] font-extrabold uppercase leading-[0.92] text-ink"
            >
              Set up once.
              <br />
              <span className="text-forest">Then it runs.</span>
            </h1>
          </MarketingReveal>
          <MarketingReveal delay={0.06} className="max-w-sm sm:pb-1.5">
            <p className="leading-relaxed text-muted-foreground">
              We set the agent up around your shop. After that, campaigns come to you as drafts: you approve the
              offer and the audience, and the agent handles the sending.
            </p>
          </MarketingReveal>
        </div>

        <MarketingReveal delay={0.08} className="mt-10 sm:mt-12">
          <ol className="border-2 border-ink bg-paper-light shadow-[8px_8px_0_var(--forest)]">
            {steps.map((step) => (
              <li
                key={step.num}
                className="grid gap-3 border-b-2 border-ink px-5 py-6 last:border-b-0 sm:px-8 sm:py-7 md:grid-cols-[4.5rem_minmax(0,0.9fr)_minmax(0,1.25fr)] md:items-start md:gap-6"
              >
                <span
                  aria-hidden="true"
                  className="font-display text-4xl font-extrabold leading-[0.8] text-tomato sm:text-[2.35rem]"
                >
                  {step.num}
                </span>
                <div>
                  <h2 className="font-display text-2xl font-extrabold uppercase leading-none text-ink">
                    {step.title}
                  </h2>
                  <span
                    className={cn(
                      "mt-3 inline-flex w-fit items-center border-2 border-ink px-2.5 py-1 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.12em]",
                      step.chipClass,
                    )}
                  >
                    {step.owner}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{step.text}</p>
              </li>
            ))}
          </ol>
        </MarketingReveal>
      </Container>
    </section>
  )
}
