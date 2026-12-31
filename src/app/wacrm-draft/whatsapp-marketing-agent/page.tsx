import type { Metadata } from "next"
import { DraftCta } from "../_components/draft-cta"
import { WhatsAppMarketingAgentSection } from "../_components/whatsapp-marketing-agent-section"

export const metadata: Metadata = {
  title: { absolute: "WhatsApp Marketing Agent | WACRM" },
  description:
    "See what the WhatsApp Marketing Agent does: finds the occasion, writes the campaign, picks the right customers, sends offers and reminders on WhatsApp, and hands replies to your WACRM inbox.",
}

export default function WhatsAppMarketingAgentPage() {
  return (
    <>
      <WhatsAppMarketingAgentSection />
      <DraftCta />
    </>
  )
}
