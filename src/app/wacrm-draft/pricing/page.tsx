import type { Metadata } from "next"
import { draftPricing, rupees } from "@/app/_drafts/wacrm-pricing"
import { DraftCta } from "../_components/draft-cta"
import { PricingSection } from "../_components/pricing-section"

export const metadata: Metadata = {
  title: { absolute: "Pricing | WACRM" },
  description: `Draft WACRM pricing for review: All Three is ${rupees(draftPricing.allThree.threeMonths)} for 3 months or ${rupees(draftPricing.allThree.sixMonths)} for 6 months. WhatsApp Agent + WhatsApp Marketing Agent is ${rupees(draftPricing.waAgentAndMarketing.threeMonths)} for 3 months or ${rupees(draftPricing.waAgentAndMarketing.sixMonths)} for 6 months, per shop.`,
}

export default function PricingPage() {
  return (
    <>
      <PricingSection />
      <DraftCta />
    </>
  )
}
