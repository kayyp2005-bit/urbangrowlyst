import { Mail, Phone } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/marketing/components/ui/accordion"
import { WhatsAppIcon } from "@/marketing/components/layout/brand-icons"
import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { siteConfig, whatsappUrl } from "@/marketing/config/site"
import { cn } from "@/marketing/lib/utils"
import { draftPricing, rupees } from "@/app/_drafts/wacrm-pricing"
import { MarketingReveal } from "./marketing-reveal"

const focusOnPaper = "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tomato/50"

const faqs = [
  {
    q: "What is the WhatsApp Marketing Agent?",
    a: "It is the campaigns agent in WACRM. It finds a reason to message your customers, writes the offer and the message, picks who should get it, sends it on WhatsApp after you approve, and brings every reply back into your WACRM inbox.",
  },
  {
    q: "What kind of campaigns can it run?",
    a: "Offers for festivals and long weekends, slow-day deals, win-backs for regulars who have not visited in a while, new-menu and brochure announcements, plus booking reminders and follow-ups.",
  },
  {
    q: "Does it message customers without asking me?",
    a: "No. The agent drafts the campaign, the offer and the audience. You check it and approve it before anything is sent.",
  },
  {
    q: "Where do customer replies go?",
    a: "Straight into your WACRM inbox, marked with the campaign they replied to. Your team can take over, or the WhatsApp Agent can answer, qualify and book the customer.",
  },
  {
    q: "Will it spam people?",
    a: "No. Campaigns go only to customers who have opted in to your WhatsApp messages, using templates Meta has approved, and customers who opt out are skipped.",
  },
  {
    q: "Will the messages sound like my shop?",
    a: "It writes from your details: what you sell, your prices, your offers and the way you talk. You can edit any draft before approving it.",
  },
  {
    q: "Can I get the WhatsApp Marketing Agent on its own?",
    a: `The smallest plan pairs the WhatsApp Marketing Agent with the WhatsApp Agent: ${rupees(draftPricing.waAgentAndMarketing.threeMonths)} for 3 months or ${rupees(draftPricing.waAgentAndMarketing.sixMonths)} for 6 months, per shop. If you also want the GBP Agent for Google, All Three brings all three agents together for ${rupees(draftPricing.allThree.threeMonths)} for 3 months or ${rupees(draftPricing.allThree.sixMonths)} for 6 months, per shop. There is no separate plan for the WhatsApp Marketing Agent alone.`,
  },
  {
    q: "How much does it cost?",
    a: `WACRM is priced by term, per shop. WhatsApp Agent + WhatsApp Marketing Agent is ${rupees(draftPricing.waAgentAndMarketing.threeMonths)} for 3 months or ${rupees(draftPricing.waAgentAndMarketing.sixMonths)} for 6 months. All Three — the GBP Agent, WhatsApp Agent and WhatsApp Marketing Agent together — is ${rupees(draftPricing.allThree.threeMonths)} for 3 months or ${rupees(draftPricing.allThree.sixMonths)} for 6 months. Prices are shown for the full term; GST and any WhatsApp message charges are extra. Multi-branch shops get a plan of their own.`,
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
        <MarketingReveal className="lg:sticky lg:top-32">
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
            Everything you might ask before handing your WhatsApp campaigns to an agent. Still unsure? Talk to a
            person.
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
        </MarketingReveal>

        <MarketingReveal delay={0.08}>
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
        </MarketingReveal>
      </Container>
    </section>
  )
}
