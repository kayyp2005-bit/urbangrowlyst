import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { cn } from "@/marketing/lib/utils"
import { WacrmReveal } from "./reveal"

const steps = [
  {
    num: "01",
    title: "We set up all three agents",
    owner: "Done for you",
    chipClass: "bg-paper-deep text-ink",
    text: "Tell us what you offer, your timings, your prices and the offers you are happy to run. We build your Google profile and train the WhatsApp Agent on your answers. We set up the WhatsApp Marketing Agent around your shop too, so there is nothing for you to build.",
  },
  {
    num: "02",
    title: "The GBP Agent gets you found",
    owner: "GBP Agent",
    chipClass: "bg-marigold text-ink",
    text: "Your listing gets cleaned up and kept active. Reviews are collected and answered, posts go out, and nearby searches start seeing a shop worth choosing.",
  },
  {
    num: "03",
    title: "The WhatsApp Agent takes the chat",
    owner: "WhatsApp Agent",
    chipClass: "bg-forest text-paper",
    text: "A lead messages your shop on WhatsApp. The agent replies straight away, answers questions, qualifies the lead and offers a time that works. The lead and booking details are saved in WACRM as it goes.",
  },
  {
    num: "04",
    title: "The booking lands with you",
    owner: "Your WACRM",
    chipClass: "bg-tomato text-paper-light",
    text: "The chat, the lead and the booking show up in your inbox and pipeline. You see who is coming, when and what they asked for. You just look after them.",
  },
  {
    num: "05",
    title: "The WhatsApp Marketing Agent brings regulars back",
    owner: "WhatsApp Marketing Agent",
    chipClass: "bg-marigold text-ink",
    text: "The agent looks for a reason to message: a festival, a long weekend, a slow weekday, or regulars who have not been in for a while. It drafts an offer in your voice, picks the right customers from your WACRM contacts, and waits for your approval. Once you approve it, the campaign goes out as a Meta-approved WhatsApp template. Every reply lands in your WACRM inbox, where the WhatsApp Agent or your team takes over.",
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
          <WacrmReveal className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h1
              id="how-title"
              className="mt-4 font-display text-[clamp(2.5rem,5vw,4.2rem)] font-extrabold uppercase leading-[0.92] text-ink"
            >
              Three agents.
              <br />
              <span className="text-forest">One relay.</span>
            </h1>
          </WacrmReveal>
          <WacrmReveal delay={0.06} className="max-w-sm sm:pb-1.5">
            <p className="leading-relaxed text-muted-foreground">
              From a local search to a confirmed booking, then campaigns that bring regulars back. Here is how the
              three agents work together. We set it up; you run your shop.
            </p>
          </WacrmReveal>
        </div>

        <WacrmReveal delay={0.08} className="mt-10 sm:mt-12">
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
        </WacrmReveal>
      </Container>
    </section>
  )
}
