import { CheckCheck } from "lucide-react"

const bubbleIn = "max-w-[88%] self-start border-2 border-ink/15 bg-paper-light px-3.5 py-2.5 text-sm leading-snug text-ink"
const bubbleOut = "max-w-[90%] self-end bg-forest px-3.5 py-2.5 text-sm leading-snug text-paper"
const timeIn = "mt-1.5 block text-right font-mono text-[0.605rem] tracking-[0.04em] text-ink/70"
const timeOut = "mt-1.5 block text-right font-mono text-[0.605rem] tracking-[0.04em] text-paper/75"

const leadRows = [
  { label: "Lead", value: "Riya" },
  { label: "Session", value: "Trial session" },
  { label: "Slot", value: "Tomorrow, 7 am" },
  { label: "Source", value: "Google → WhatsApp" },
]

export function WacrmWaArt() {
  return (
    <figure className="relative mx-auto w-full max-w-[460px] lg:mx-0">
      <div className="rotate-[1.1deg] border-2 border-ink bg-paper-light text-ink shadow-[8px_8px_0_var(--marigold)]">
        {/* Chat header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-forest font-display text-lg font-extrabold text-paper">
              IO
            </span>
            <div className="min-w-0">
              <p className="font-display text-xl font-extrabold uppercase leading-[0.95]">Iron &amp; Oak Gym</p>
              <p className="mt-1 font-mono text-[0.638rem] uppercase tracking-[0.13em] text-ink/70">
                WhatsApp · Example chat
              </p>
            </div>
          </div>
          <span className="stamp shrink-0 text-forest">WhatsApp Agent</span>
        </div>

        {/* Example conversation */}
        <div className="flex flex-col gap-3 bg-paper px-4 py-5 sm:px-5">
          <p className={bubbleIn}>
            Hi! Saw you on Google. Can I book a trial session tomorrow?
            <span className={timeIn}>7:42 pm</span>
          </p>
          <p className={bubbleOut}>
            Yes, 7 am tomorrow is free. What name should I book it under?
            <span className={timeOut}>7:42 pm</span>
          </p>
          <p className={bubbleIn}>
            Riya. Also, it&apos;s my first time — can a trainer show me around?
            <span className={timeIn}>7:43 pm</span>
          </p>
          <p className={bubbleOut}>
            Noted, Riya. Trial session tomorrow at 7 am, and a trainer will show you around. Booked!
            <span className={timeOut}>7:43 pm</span>
          </p>
        </div>

        {/* What lands in WACRM */}
        <div className="border-t-2 border-ink bg-paper-light px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.13em] text-tomato">
              Saved to your WACRM inbox
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-forest">
              <CheckCheck className="size-3.5" aria-hidden="true" />
              Booked
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {leadRows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3 border-b border-ink/10 pb-1.5"
              >
                <dt className="font-mono text-[0.638rem] uppercase tracking-[0.1em] text-ink/65">{row.label}</dt>
                <dd className="text-sm font-semibold text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <figcaption className="sr-only">
        Example WhatsApp chat where the WhatsApp Agent answers a lead from Google, asks for their name, notes it is their
        first visit, books a trial session for tomorrow at 7 am with a trainer walkthrough and saves the lead to the
        WACRM inbox.
      </figcaption>
    </figure>
  )
}
