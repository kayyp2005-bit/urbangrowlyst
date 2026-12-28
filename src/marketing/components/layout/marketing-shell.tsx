import { marketingFontVariables } from "./marketing-fonts";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { FloatingActions } from "./floating-actions";

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`marketing-site grain min-h-screen bg-paper text-ink ${marketingFontVariables}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border-2 focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="overflow-x-clip">
        {children}
      </main>
      <Footer />
      <FloatingActions />
    </div>
  );
}
