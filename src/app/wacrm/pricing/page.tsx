import type { Metadata } from "next"
import { wacrmPricing, rupees } from "@/app/_wacrm/wacrm-pricing"
import { WacrmCta } from "../_components/cta"
import { PricingSection } from "../_components/pricing-section"

export const metadata: Metadata = {
  title: { absolute: "Pricing | WACRM" },
  description: `WACRM pricing: All Three is ${rupees(wacrmPricing.allThree.threeMonths)} for 3 months or ${rupees(wacrmPricing.allThree.sixMonths)} for 6 months. WhatsApp Agent + WhatsApp Marketing Agent is ${rupees(wacrmPricing.waAgentAndMarketing.threeMonths)} for 3 months or ${rupees(wacrmPricing.waAgentAndMarketing.sixMonths)} for 6 months, per shop.`,
}

export default function PricingPage() {
  return (
    <>
      <PricingSection />
      <WacrmCta />
    </>
  )
}
