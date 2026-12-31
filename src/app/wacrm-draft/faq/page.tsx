import type { Metadata } from "next"
import { DraftCta } from "../_components/draft-cta"
import { FaqSection } from "../_components/faq-section"

export const metadata: Metadata = {
  title: { absolute: "FAQ | WACRM" },
  description:
    "Answers to common questions about WACRM: what the GBP Agent, WhatsApp Agent and WhatsApp Marketing Agent do, where leads and bookings go, setup, and draft pricing.",
}

export default function FaqPage() {
  return (
    <>
      <FaqSection />
      <DraftCta />
    </>
  )
}
