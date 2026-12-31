import { CheckCheck, MessageCircle, Search, Star, TrendingUp } from "lucide-react"
import { cn } from "@/marketing/lib/utils"
import styles from "../wacrm-draft.module.css"

const bubbleIn = "max-w-[87%] self-start border border-ink/15 bg-paper-deep px-3 py-2 text-sm leading-snug text-ink"
const bubbleOut = "max-w-[88%] self-end bg-forest px-3 py-2 text-sm leading-snug text-paper"
const timeIn = "mt-1 block text-right font-mono text-[0.605rem] tracking-[0.04em] text-ink/70"
const timeOut = "mt-1 block text-right font-mono text-[0.605rem] tracking-[0.04em] text-paper/75"

export function DraftHeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[500px] pb-8 lg:mr-0">
      {/* GBP Agent tab */}
      <div className={cn(styles.tag, "relative z-20 -mb-2.5 ml-2 flex w-fit items-center gap-2 border-2 border-ink bg-marigold px-3 py-1.5 text-ink shadow-[3px_3px_0_rgba(0,0,0,0.35)] sm:ml-4")}>
        <Search className="size-3.5" aria-hidden="true" />
        <span className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.13em]">
          GBP Agent · gets you found
        </span>
      </div>

      {/* Example Google local result */}
      <div className={cn(styles.gcard, "relative z-10 mr-4 border-2 border-ink bg-paper-light p-4 text-ink shadow-[6px_6px_0_rgba(0,0,0,0.35)] sm:mr-10 sm:p-5")}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-ink/20 pb-2.5">
          <span className="flex items-center gap-2 font-mono text-xs text-ink/75 sm:text-sm">
            <Search className="size-4 shrink-0" aria-hidden="true" />
            best gym near me
          </span>
          <span className="font-mono text-[0.638rem] font-semibold uppercase tracking-[0.12em] text-tomato">
            Example search
          </span>
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[0.638rem] uppercase tracking-[0.13em] text-ink/65">Local result · Example</p>
            <p className="mt-1.5 font-display text-2xl font-extrabold uppercase leading-none sm:text-[1.7rem]">
              Iron &amp; Oak Gym
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[0.748rem] text-ink/70">
              <Star className="size-3.5 fill-marigold text-marigold" aria-hidden="true" />
              4.9 · 412 reviews · Bandra
            </p>
          </div>
          <span className="flex shrink-0 flex-col items-center gap-1 border border-forest px-2 py-1.5 text-forest">
            <TrendingUp className="size-3.5" aria-hidden="true" />
            <span className="text-center font-mono text-[0.55rem] font-semibold uppercase leading-[1.15] tracking-[0.08em]">
              Top
              <br />
              result
            </span>
          </span>
        </div>
      </div>

      {/* WhatsApp Agent tab */}
      <div className={cn(styles.tag, "relative z-20 -mb-2.5 mt-4 flex w-fit items-center gap-2 border-2 border-ink bg-paper-light px-3 py-1.5 text-ink shadow-[3px_3px_0_rgba(0,0,0,0.35)] sm:mr-2 ml-auto")}>
        <MessageCircle className="size-3.5 text-tomato" aria-hidden="true" />
        <span className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.13em]">
          WhatsApp Agent · answers &amp; books
        </span>
      </div>

      {/* Example WhatsApp chat */}
      <div className={cn(styles.chat, "relative z-10 ml-4 border-2 border-ink bg-paper-light text-ink shadow-[6px_6px_0_rgba(0,0,0,0.35)] sm:ml-10")}>
        <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-forest font-display text-sm font-extrabold text-paper">
              IO
            </span>
            <div className="min-w-0">
              <p className="font-display text-lg font-extrabold uppercase leading-[0.95]">Iron &amp; Oak Gym</p>
              <p className="mt-1 font-mono text-[0.638rem] uppercase tracking-[0.12em] text-ink/65">
                WhatsApp · Example chat
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2.5 px-4 py-4">
          <p className={bubbleIn}>
            Hi! Saw you on Google. Can I book a trial session tomorrow?
            <span className={timeIn}>7:42 pm</span>
          </p>
          <p className={bubbleOut}>
            Yes, 7 am tomorrow is free. What name should I book it under?
            <span className={timeOut}>7:42 pm</span>
          </p>
          <p className={bubbleIn}>
            Riya. See you at 7!
            <span className={timeIn}>7:43 pm</span>
          </p>
          <p className={bubbleOut}>
            Booked, Riya: trial session tomorrow at 7 am. I&apos;ll let the team know.
            <span className={timeOut}>7:43 pm</span>
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-ink/20 px-4 py-2.5">
          <span className="font-mono text-[0.616rem] uppercase tracking-[0.1em] text-ink/65">
            Lead saved · Trial session · Tomorrow 7 am
          </span>
          <CheckCheck className="size-4 shrink-0 text-forest" aria-hidden="true" />
        </div>
      </div>

      {/* Booked stamp */}
      <div
        className={cn(
          styles.booked,
          "absolute bottom-0 right-0 z-30 border-[3px] border-tomato bg-paper-light px-2 py-1.5 text-tomato shadow-[3px_3px_0_rgba(0,0,0,0.35)]",
        )}
      >
        <div className="border-2 border-tomato/60 px-3 py-1 text-center">
          <span className="block font-display text-2xl font-extrabold uppercase leading-none tracking-[0.03em] sm:text-3xl">
            Booked
          </span>
          <span className="mt-1 block font-mono text-[0.55rem] font-semibold uppercase leading-none tracking-[0.22em]">
            Example
          </span>
        </div>
      </div>
    </div>
  )
}
