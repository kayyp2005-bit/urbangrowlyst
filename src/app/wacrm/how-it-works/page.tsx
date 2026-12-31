import type { Metadata } from "next"
import { WacrmCta } from "../_components/cta"
import { HowItWorksSection } from "../_components/how-it-works-section"

export const metadata: Metadata = {
  title: { absolute: "How it works | WACRM" },
  description:
    "How WACRM's three agents work as one relay: the GBP Agent gets you found on Google, the WhatsApp Agent answers and books leads, and the WhatsApp Marketing Agent brings regulars back with approved campaigns.",
}

export default function HowItWorksPage() {
  return (
    <>
      <HowItWorksSection />
      <WacrmCta />
    </>
  )
}
