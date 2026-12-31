import type { Metadata, Viewport } from "next"
import { MarketingFooter } from "./_components/marketing-footer"
import { MarketingNavbar } from "./_components/marketing-navbar"

export const metadata: Metadata = {
  title: {
    absolute: "WhatsApp Marketing Agent | Campaigns out. Regulars back.",
  },
  description:
    "Meet the WhatsApp Marketing Agent from WACRM. It finds the occasion, writes the offer, picks the right customers and sends campaigns on WhatsApp — then hands every reply to your WACRM inbox.",
  robots: {
    index: false,
    follow: false,
  },
}

export const viewport: Viewport = {
  themeColor: "#17402F",
  width: "device-width",
  initialScale: 1,
}

export default function WaMarketingAgentDraftLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div id="top" className="marketing-site draft-type grain min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border-2 focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <MarketingNavbar />
      <main id="main" className="overflow-x-clip">
        {children}
      </main>
      <MarketingFooter />
    </div>
  )
}
