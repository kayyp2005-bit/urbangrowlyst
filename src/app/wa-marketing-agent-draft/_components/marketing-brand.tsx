import Link from "next/link"
import { LogoMark } from "@/marketing/components/layout/logo"
import { cn } from "@/marketing/lib/utils"

export function MarketingBrand({
  variant = "dark",
  className,
}: {
  variant?: "dark" | "light"
  className?: string
}) {
  return (
    <Link
      href="/wa-marketing-agent-draft"
      aria-label="Urban Growlyst — WhatsApp Marketing Agent home"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        variant === "light"
          ? "focus-visible:ring-marigold focus-visible:ring-offset-forest"
          : "focus-visible:ring-tomato/60 focus-visible:ring-offset-paper",
        className,
      )}
    >
      <LogoMark
        variant={variant}
        className="transition-transform duration-200 group-hover:-rotate-3 motion-reduce:transition-none"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.35rem] font-extrabold uppercase leading-[0.85] tracking-[0.01em]",
            variant === "light" ? "text-paper" : "text-ink",
          )}
        >
          Urban
        </span>
        <span
          className={cn(
            "mt-1 font-mono text-[0.572rem] font-semibold uppercase tracking-[0.3em]",
            variant === "light" ? "text-marigold" : "text-tomato",
          )}
        >
          Growlyst
        </span>
      </span>
    </Link>
  )
}
