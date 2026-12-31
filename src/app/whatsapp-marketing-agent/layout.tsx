import type { Metadata, Viewport } from "next"
import { siteConfig } from "@/marketing/config/site"
import { MarketingFooter } from "./_components/marketing-footer"
import { MarketingNavbar } from "./_components/marketing-navbar"

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    absolute: "WhatsApp Marketing Agent | Campaigns out. Regulars back.",
  },
  description:
    "Meet the WhatsApp Marketing Agent from WACRM. It finds the occasion, writes the offer, picks the right customers and sends campaigns on WhatsApp — then hands every reply to your WACRM inbox.",
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: "#17402F",
  width: "device-width",
  initialScale: 1,
}

export default function WhatsAppMarketingAgentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div id="top" className="marketing-site product-type grain min-h-screen bg-paper text-ink">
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
