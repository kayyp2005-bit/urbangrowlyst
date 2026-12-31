import type { Metadata, Viewport } from "next"
import { siteConfig } from "@/marketing/config/site"
import { WacrmFooter } from "./_components/footer"
import { WacrmNavbar } from "./_components/navbar"

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    absolute: "WACRM | Found on Google. Booked on WhatsApp.",
  },
  description:
    "WACRM gives local shops three AI agents: a GBP Agent that gets you found on Google, a WhatsApp Agent that answers WhatsApp leads, qualifies them and books them in, and a WhatsApp Marketing Agent that runs campaigns to bring regulars back.",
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

export default function WacrmLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div id="top" className="marketing-site product-type grain min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border-2 focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <WacrmNavbar />
      <main id="main" className="overflow-x-clip">
        {children}
      </main>
      <WacrmFooter />
    </div>
  )
}
