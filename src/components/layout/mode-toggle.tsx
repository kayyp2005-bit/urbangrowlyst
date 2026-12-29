"use client";

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

import { useTranslations } from "next-intl";

/**
 * Light/dark mode toggle — a single icon button that flips the app
 * between Paper and Night press. Sun shows in light mode (click → go
 * dark), moon shows in dark mode (click → go light); the label always
 * names the destination so screen-reader users hear what the click does.
 *
 * 40×40 hit target to match the header's other touch controls.
 */
export function ModeToggle({ className }: { className?: string }) {
  const t = useTranslations("ModeToggle");
  const tAppearance = useTranslations("Settings.appearance");
  const { mode, toggleMode } = useTheme();
  const goingTo = mode === "dark" ? "light" : "dark";
  const switchLabel = t("switchMode", { mode: tAppearance(`modes.${goingTo}`) });

  return (
    <button
      type="button"
      onClick={toggleMode}
      aria-label={switchLabel}
      title={switchLabel}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-[4px] border-2 border-foreground/20 bg-card text-foreground shadow-[2px_2px_0_0_var(--crm-shadow)] transition-all hover:-translate-y-px hover:border-foreground hover:bg-card-2 hover:shadow-[3px_3px_0_0_var(--crm-shadow)] focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none active:translate-x-px active:translate-y-px active:shadow-none",
        className,
      )}
    >
      {mode === "dark" ? (
        <Moon className="h-[18px] w-[18px]" />
      ) : (
        <Sun className="h-[18px] w-[18px]" />
      )}
    </button>
  );
}
