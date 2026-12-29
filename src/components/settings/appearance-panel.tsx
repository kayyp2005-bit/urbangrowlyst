"use client";

import { Check, Moon, Palette, Sun, SunMoon } from "lucide-react";

import { useTheme } from "@/hooks/use-theme";
import { MODES, THEMES, type Mode, type ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { SettingsPanelHead } from "./settings-panel-head";

/**
 * Appearance panel — Paper / Night press mode + house-ink picker.
 *
 * Two independent controls: a mode toggle (light / dark) and the
 * accent grid. Either applies + persists immediately. No save button:
 * each change is a single attribute swap on <html>, there's nothing
 * to roll back.
 *
 * Persistence: localStorage only (device-scoped). The boot script in
 * layout.tsx replays both choices before first paint on subsequent
 * loads.
 */
export function AppearancePanel() {
  const { theme, setTheme, mode, setMode } = useTheme();
  const t = useTranslations("Settings.appearance");

  return (
    <section className="crm-scope max-w-3xl animate-in fade-in-50 duration-200">
      <SettingsPanelHead
        title={t("title")}
        description={t("description")}
      />

      <div className="space-y-4">
        <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          <SunMoon className="size-3.5" />
          {t("mode")}
        </h3>

        <div
          role="radiogroup"
          aria-label={t("colorMode")}
          className="grid max-w-lg grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {MODES.map((m) => (
            <ModeCard
              key={m}
              mode={m}
              isActive={m === mode}
              onPick={() => setMode(m)}
            />
          ))}
        </div>
      </div>

      <div className="crm-cut-line my-7" aria-hidden />

      <div className="space-y-4">
        <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          <Palette className="size-3.5" />
          {t("accentColor")}
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((tObj) => (
            <ThemeCard
              key={tObj.id}
              id={tObj.id}
              name={t(`themes.${tObj.id}.name`)}
              tagline={t(`themes.${tObj.id}.tagline`)}
              swatch={tObj.swatch}
              isActive={tObj.id === theme}
              onPick={() => setTheme(tObj.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function ModeCard({
  mode,
  isActive,
  onPick,
}: {
  mode: Mode;
  isActive: boolean;
  onPick: () => void;
}) {
  const t = useTranslations("Settings.appearance");
  const isLight = mode === "light";
  const Icon = isLight ? Sun : Moon;
  return (
    <button
      type="button"
      role="radio"
      onClick={onPick}
      aria-checked={isActive}
      aria-label={t("useMode", { mode: t(`modes.${mode}`) })}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg border-2 bg-card p-4 text-left transition-all",
        isActive
          ? "border-foreground shadow-[3px_3px_0_0_var(--crm-shadow-strong)]"
          : "border-border hover:border-foreground/50 hover:shadow-[2px_2px_0_0_var(--crm-shadow)]",
      )}
    >
      {/* Miniature of the mode: paper sheet vs night press sheet. */}
      <span
        aria-hidden
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border-2",
          isLight
            ? "border-foreground bg-[#f3ebdb] text-[#1c1913]"
            : "border-foreground bg-[#111a15] text-[#f3ebdb]",
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="flex-1">
        <span className="block text-sm font-bold text-foreground">
          {t(`modes.${mode}`)}
        </span>
        <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {isLight ? "Paper" : "Night press"}
        </span>
      </span>
      {isActive && (
        <span className="inline-flex items-center gap-1 rounded-[2px] bg-foreground px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-background">
          <Check className="h-3 w-3" />
          {t("active")}
        </span>
      )}
    </button>
  );
}

function ThemeCard({
  id,
  name,
  tagline,
  swatch,
  isActive,
  onPick,
}: {
  id: ThemeId;
  name: string;
  tagline: string;
  swatch: string;
  isActive: boolean;
  onPick: () => void;
}) {
  const t = useTranslations("Settings.appearance");
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={isActive}
      aria-label={t("useTheme", { name })}
      className={cn(
        "group relative flex flex-col gap-3 overflow-hidden rounded-lg border-2 bg-card p-4 text-left transition-all",
        isActive
          ? "border-foreground shadow-[3px_3px_0_0_var(--crm-shadow-strong)]"
          : "border-border hover:border-foreground/50 hover:shadow-[2px_2px_0_0_var(--crm-shadow)]",
      )}
    >
      <div className="flex items-start justify-between">
        <span
          aria-hidden
          className="h-9 w-9 shrink-0 rounded-full border-2 border-foreground"
          style={{ background: swatch }}
        />
        {isActive && (
          <span className="crm-stamp text-foreground">
            <span className="inline-flex items-center gap-1">
              <Check className="h-3 w-3" />
              {t("active")}
            </span>
          </span>
        )}
      </div>
      <div>
        <div className="font-heading text-xl font-extrabold uppercase leading-none tracking-[0.02em] text-foreground">
          {name}
        </div>
        <div className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {tagline}
        </div>
      </div>
      {/* Ink strip: the active ink next to the fixed house colours. */}
      <div
        className="mt-auto flex h-2.5 overflow-hidden rounded-[1px] border border-foreground/60"
        aria-hidden
      >
        <span className="flex-1" style={{ background: swatch }} />
        <span className="w-6 bg-[#e8ac3a]" />
        <span className="w-6 bg-[#0e2b20]" />
        <span className="w-6 bg-[#f3ebdb]" />
        <span className="w-6 bg-[#1c1913]" />
      </div>
      <span className="sr-only">{t("themeId", { id })}</span>
    </button>
  );
}
