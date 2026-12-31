import type { Metadata } from "next"
import { DraftCta } from "../_components/draft-cta"
import { GbpAgentSection } from "../_components/gbp-agent-section"

export const metadata: Metadata = {
  title: { absolute: "GBP Agent | WACRM" },
  description:
    "See what the GBP Agent does for your local shop: a complete Google Business Profile, fresh reviews replied to, and regular posts that keep you found.",
}

export default function GbpAgentPage() {
  return (
    <>
      <GbpAgentSection />
      <DraftCta />
    </>
  )
}
