import type { Metadata } from "next"
import { wacrmPricing, rupees } from "@/app/_wacrm/wacrm-pricing"
import { MarketingCta } from "../_components/marketing-cta"
import { PricingSection } from "../_components/pricing-section"

export const metadata: Metadata = {
  title: { absolute: "Pricing | WhatsApp Marketing Agent" },
  description: `WACRM pricing: WhatsApp Agent + WhatsApp Marketing Agent is ${rupees(wacrmPricing.waAgentAndMarketing.threeMonths)} for 3 months or ${rupees(wacrmPricing.waAgentAndMarketing.sixMonths)} for 6 months, and All Three with the GBP Agent is ${rupees(wacrmPricing.allThree.threeMonths)} for 3 months or ${rupees(wacrmPricing.allThree.sixMonths)} for 6 months, per shop.`,
}

export default function PricingPage() {
  return (
    <>
      <PricingSection />
      <MarketingCta />
    </>
  )
}
