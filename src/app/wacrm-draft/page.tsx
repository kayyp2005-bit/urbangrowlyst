import { DraftCta } from "./_components/draft-cta"
import { DraftHero } from "./_components/draft-hero"
import { OverviewAgents } from "./_components/overview-agents"
import { WhyBothSection } from "./_components/why-both-section"

export default function WacrmDraftPage() {
  return (
    <>
      <DraftHero />
      <WhyBothSection />
      <OverviewAgents />
      <DraftCta />
    </>
  )
}
