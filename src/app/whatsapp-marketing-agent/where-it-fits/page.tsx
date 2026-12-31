import type { Metadata } from "next"
import { MarketingCta } from "../_components/marketing-cta"
import { WhereItFitsSection } from "../_components/where-it-fits-section"

export const metadata: Metadata = {
  title: { absolute: "Where it fits | WhatsApp Marketing Agent" },
  description:
    "How the WhatsApp Marketing Agent fits beside the GBP Agent and the WhatsApp Agent: one counter, three jobs, and how the three agents work together for your shop.",
}

export default function WhereItFitsPage() {
  return (
    <>
      <WhereItFitsSection />
      <MarketingCta />
    </>
  )
}
