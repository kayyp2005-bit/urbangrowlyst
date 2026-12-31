import { WacrmCta } from "./_components/cta"
import { WacrmHero } from "./_components/hero"
import { OverviewAgents } from "./_components/overview-agents"
import { WhyBothSection } from "./_components/why-both-section"

export default function WacrmPage() {
  return (
    <>
      <WacrmHero />
      <WhyBothSection />
      <OverviewAgents />
      <WacrmCta />
    </>
  )
}
