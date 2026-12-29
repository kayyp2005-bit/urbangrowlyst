import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * UrbanGrowlyst brand mark — the same roundel the public website uses
 * (forest field, dashed inner ring, "G", leaf) with a light/dark tone
 * switch for forest-deep sidebars vs. cream-paper auth screens.
 *
 * Buying-team note: "Urban Growlyst" (public site) vs "UrbanGrowlyst"
 * (this app) is deliberate. Keep both spellings exactly as written.
 */
export function CrmLogoMark({
  className,
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const reversed = tone === "light";
  const field = reversed ? "var(--paper)" : "var(--forest)";
  const letter = reversed ? "var(--forest)" : "var(--paper)";
  const leaf = reversed ? "var(--tomato)" : "var(--marigold)";
  const vein = reversed ? "var(--paper)" : "var(--forest)";

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("size-10 shrink-0", className)}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="29"
        fill={field}
        stroke="var(--ink)"
        strokeWidth="3"
      />
      <circle
        cx="32"
        cy="32"
        r="22.5"
        fill="none"
        stroke={letter}
        strokeWidth="1.2"
        strokeDasharray="1.6 3.2"
        opacity={reversed ? 0.55 : 0.6}
      />
      <path
        d="M42 23a14.5 14.5 0 1 0 2.4 13.6v-5.6h-9"
        fill="none"
        stroke={letter}
        strokeWidth="5.1"
      />
      <path d="M43.6 20.8l3.4-4.6" stroke={leaf} strokeWidth="2.2" />
      <path
        d="M47 16.2c.3-4.8 3.9-8.2 8.7-8.4-.3 4.8-3.9 8.2-8.7 8.4z"
        fill={leaf}
      />
      <path
        d="M47 16.2c2.8-1.2 4.8-3.2 5.9-6"
        stroke={vein}
        strokeWidth="1.1"
        opacity=".55"
      />
    </svg>
  );
}

/**
 * Wordmark: "Urban" in Big Shoulders + "Growlyst" in tracked-out mono,
 * matching the website's two-line lockup. `tone="light"` is for dark
 * surfaces, `tone="dark"` for paper.
 */
export function CrmWordmark({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const light = tone === "light";
  return (
    <span className={cn("flex flex-col leading-none", className)}>
      <span
        className={cn(
          "font-display text-[1.35rem] leading-[0.85] font-extrabold tracking-[0.01em] uppercase",
          light ? "text-[var(--paper)]" : "text-[var(--ink)]",
        )}
      >
        Urban
      </span>
      <span
        className={cn(
          "mt-1 font-mono text-[0.5rem] font-semibold tracking-[0.3em] uppercase",
          light ? "text-[var(--marigold)]" : "text-[var(--tomato)]",
        )}
      >
        Growlyst
      </span>
    </span>
  );
}

export function CrmLogo({
  href = "/dashboard",
  tone = "light",
  className,
  markClassName,
  onClick,
}: {
  href?: string;
  tone?: "light" | "dark";
  className?: string;
  markClassName?: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label="UrbanGrowlyst"
      className={cn("group flex items-center gap-2.5", className)}
    >
      <CrmLogoMark
        tone={tone}
        className={cn(
          "size-9 transition-transform duration-200 group-hover:-rotate-3",
          markClassName,
        )}
      />
      <CrmWordmark tone={tone} />
    </Link>
  );
}
