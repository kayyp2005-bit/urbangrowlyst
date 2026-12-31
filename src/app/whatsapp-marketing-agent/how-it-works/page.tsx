import type { Metadata } from "next"
import { HowItWorksSection } from "../_components/how-it-works-section"
import { MarketingCta } from "../_components/marketing-cta"

export const metadata: Metadata = {
  title: { absolute: "How it works | WhatsApp Marketing Agent" },
  description:
    "How the WhatsApp Marketing Agent is set up for your shop: campaigns drafted for your approval, sent on WhatsApp, with every reply back in your WACRM inbox.",
}

export default function HowItWorksPage() {
  return (
    <>
      <HowItWorksSection />
      <MarketingCta />
    </>
  )
}
