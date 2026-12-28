import type { Metadata } from "next";
import { siteConfig } from "@/marketing/config/site";

// Unmatched URLs land on the catch-all page, which throws notFound(). Next
// resolves 404 metadata from the route's layouts (not page or nested
// not-found exports), so the 404 metadata lives in this server-only layout.
export const metadata: Metadata = {
  title: { absolute: `Page not found | ${siteConfig.name}` },
  description: "Sorry, we couldn't find that page.",
  // Clear the marketing layout's index/follow; Next injects noindex for 404s.
  robots: null,
};

export default function CatchAllNotFoundLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
