import type { Metadata } from "next"
import { DraftCta } from "../_components/draft-cta"
import { WaAgentSection } from "../_components/wa-agent-section"

export const metadata: Metadata = {
  title: { absolute: "WhatsApp Agent | WACRM" },
  description:
    "See how the WhatsApp Agent answers WhatsApp leads straight away, qualifies them and books them in, saving every lead and booking in your WACRM pipeline.",
}

export default function WaAgentPage() {
  return (
    <>
      <WaAgentSection />
      <DraftCta />
    </>
  )
}
