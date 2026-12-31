import type { Metadata } from "next"
import { ExampleSection } from "../_components/example-section"
import { MarketingCta } from "../_components/marketing-cta"

export const metadata: Metadata = {
  title: { absolute: "Example campaign | WhatsApp Marketing Agent" },
  description:
    "An illustrative tours and travel agency campaign with the WhatsApp Marketing Agent: an upcoming long weekend, a draft offer in the agency's voice, and a traveller's reply landing in WACRM.",
}

export default function ExamplePage() {
  return (
    <>
      <ExampleSection />
      <MarketingCta />
    </>
  )
}
