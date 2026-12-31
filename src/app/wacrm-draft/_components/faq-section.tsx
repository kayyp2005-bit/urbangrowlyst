import { Mail, Phone } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/marketing/components/ui/accordion"
import { WhatsAppIcon } from "@/marketing/components/layout/brand-icons"
import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { siteConfig, whatsappUrl } from "@/marketing/config/site"
import { cn } from "@/marketing/lib/utils"
import { draftPricing, rupees } from "@/app/_drafts/wacrm-pricing"
import { DraftReveal } from "./draft-reveal"

const focusOnPaper = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"

const faqs = [
  {
    q: "What is WACRM?",
    a: "WACRM is a WhatsApp-first CRM with AI agents built for local shops. The GBP Agent works on your Google Business Profile to get you found. The WhatsApp Agent answers the WhatsApp messages that follow, qualifies each lead and books the visit. A third agent, the WhatsApp Marketing Agent, runs the campaigns that bring regulars back. Everything shares one inbox, pipeline and customer list.",
  },
  {
    q: "Do I need a website?",
    a: "No. Your Google Business Profile and your WhatsApp number do the selling. The agents work on those, and everything they collect lands in your WACRM dashboard.",
  },
  {
    q: "What does the GBP Agent actually do?",
    a: "It works on your Google Business Profile: keeping your details complete, helping happy customers leave honest reviews, replying to new reviews and posting updates. The aim is simple: show up higher when nearby people search for what you sell.",
  },
  {
    q: "What does the WhatsApp Agent do when someone messages?",
    a: "It replies straight away using the details you gave us, answers common questions, asks what you need to qualify the lead and offers a time to book. If a chat needs a person, it hands over to you with the full history.",
  },
  {
    q: "Can WACRM send WhatsApp campaigns to customers?",
    a: "Yes. Campaigns are handled by the WhatsApp Marketing Agent, our third agent. It finds the occasion, drafts the offer, picks the customers and sends it as a Meta-approved WhatsApp template. You approve every campaign before it goes out, and replies land in the same WACRM inbox. It is included in WhatsApp Agent + WhatsApp Marketing Agent and in All Three.",
  },
  {
    q: "Will the WhatsApp Agent sound like a robot?",
    a: "It is set up in your tone, with your services, timings and prices. It is not trying to be your friend. It is quick, clear and helpful, and it knows when to fetch a human.",
  },
  {
    q: "Where do the leads and bookings go?",
    a: "Every chat, lead and booking shows up in your WACRM inbox and pipeline. Replies to a WhatsApp Marketing Agent campaign land in the same inbox too. You can see who is coming, when and what they asked for, and step in at any point.",
  },
  {
    q: "How much does WACRM cost?",
    a: `WACRM is priced by term, per shop. All Three — the GBP Agent, WhatsApp Agent and WhatsApp Marketing Agent together — is ${rupees(draftPricing.allThree.threeMonths)} for 3 months or ${rupees(draftPricing.allThree.sixMonths)} for 6 months. WhatsApp Agent + WhatsApp Marketing Agent is ${rupees(draftPricing.waAgentAndMarketing.threeMonths)} for 3 months or ${rupees(draftPricing.waAgentAndMarketing.sixMonths)} for 6 months. Prices are shown for the full term; GST and any WhatsApp message charges are extra. Multi-branch shops get a plan of their own.`,
  },
  {
    q: "How long does setup take?",
    a: "Most of the setup is done for you. On the demo call we will look at your shop and give you a clear timeline before you commit to anything.",
  },
]

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="scroll-mt-20 border-b-2 border-ink bg-paper py-16 sm:py-24 lg:scroll-mt-28"
    >
      <Container className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-start lg:gap-14">
        <DraftReveal className="lg:sticky lg:top-32">
          <Eyebrow>FAQ</Eyebrow>
          <h1
            id="faq-title"
            className="mt-4 font-display text-[clamp(2.5rem,4.8vw,4rem)] font-extrabold uppercase leading-[0.92] text-ink"
          >
            Good questions.
            <br />
            Plain answers.
          </h1>
          <p className="mt-5 max-w-sm leading-relaxed text-muted-foreground">
            Everything you might ask before handing your Google profile and WhatsApp to three AI agents. Still unsure?
            Talk to a person.
          </p>
          <ul className="mt-7 flex flex-col gap-3 border-t-2 border-ink pt-6 text-sm">
            <li>
              <a
                href={`tel:${siteConfig.phoneLink}`}
                className={cn(
                  "inline-flex items-center gap-2.5 font-semibold text-ink transition-colors hover:text-tomato",
                  focusOnPaper,
                )}
              >
                <Phone className="size-4 text-tomato" aria-hidden="true" />
                {siteConfig.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex items-center gap-2.5 font-semibold text-ink transition-colors hover:text-tomato",
                  focusOnPaper,
                )}
              >
                <WhatsAppIcon className="size-4 text-tomato" aria-hidden="true" />
                WhatsApp us
              </a>
            </li>
            <li>
              <a
                href={`mailto:${siteConfig.email}`}
                className={cn(
                  "inline-flex items-center gap-2.5 break-all font-semibold text-ink transition-colors hover:text-tomato",
                  focusOnPaper,
                )}
              >
                <Mail className="size-4 shrink-0 text-tomato" aria-hidden="true" />
                {siteConfig.email}
              </a>
            </li>
          </ul>
        </DraftReveal>

        <DraftReveal delay={0.08}>
          <div className="border-2 border-ink bg-paper-light px-5 shadow-[8px_8px_0_var(--forest)] sm:px-8">
            <Accordion defaultValue={["item-0"]}>
              {faqs.map((faq, index) => (
                <AccordionItem
                  key={faq.q}
                  value={`item-${index}`}
                  className="border-b border-ink/20 last:border-b-0"
                >
                  <AccordionTrigger className="group items-center gap-5 py-5 text-left hover:no-underline focus-visible:ring-2 focus-visible:ring-tomato/40">
                    <span className="flex flex-1 items-baseline gap-4">
                      <span className="font-mono text-[0.682rem] font-semibold tracking-[0.1em] text-tomato">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="font-display text-xl font-extrabold uppercase leading-tight text-ink sm:text-2xl">
                        {faq.q}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-6 text-[1.078rem] leading-relaxed text-muted-foreground sm:pl-10">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </DraftReveal>
      </Container>
    </section>
  )
}
