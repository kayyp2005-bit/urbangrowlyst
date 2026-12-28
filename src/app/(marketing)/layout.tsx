import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/marketing/config/site";
import { MarketingShell } from "@/marketing/components/layout/marketing-shell";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    absolute: `${siteConfig.name} | Turn Google searches into loyal customers`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-icon.png",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#17402F",
  width: "device-width",
  initialScale: 1,
};

export default function MarketingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <MarketingShell>{children}</MarketingShell>;
}
