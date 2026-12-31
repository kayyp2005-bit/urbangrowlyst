import type { Metadata } from "next"
import { FaqSection } from "../_components/faq-section"
import { MarketingCta } from "../_components/marketing-cta"

export const metadata: Metadata = {
  title: { absolute: "FAQ | WhatsApp Marketing Agent" },
  description:
    "Answers to common questions about the WhatsApp Marketing Agent: approvals, opted-in customers, message tone, where replies go, and draft pricing.",
}

export default function FaqPage() {
  return (
    <>
      <FaqSection />
      <MarketingCta />
    </>
  )
}
