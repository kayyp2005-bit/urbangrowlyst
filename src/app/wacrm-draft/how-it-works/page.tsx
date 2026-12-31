import type { Metadata } from "next"
import { DraftCta } from "../_components/draft-cta"
import { HowItWorksSection } from "../_components/how-it-works-section"

export const metadata: Metadata = {
  title: { absolute: "How it works | WACRM" },
  description:
    "How the GBP Agent and the WhatsApp Agent work as one relay, from a local Google search to a confirmed booking in your WACRM inbox.",
}

export default function HowItWorksPage() {
  return (
    <>
      <HowItWorksSection />
      <DraftCta />
    </>
  )
}
