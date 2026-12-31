import { CalendarRange, Check, CheckCheck, MessageCircle } from "lucide-react"

const campaignRows = [
  { label: "Occasion", value: "Long weekend · 3 nights away" },
  { label: "Audience", value: "Past travellers · 128 customers" },
  { label: "Offer", value: "Hill-station escape · ₹12,999 per person" },
  { label: "Approved", value: "By you · 10:01 am" },
]

const report = [
  { label: "Sent", value: "128" },
  { label: "Read", value: "96" },
  { label: "Replied", value: "7" },
]

export function MarketingExampleArt() {
  return (
    <figure className="relative mx-auto w-full max-w-[520px] lg:mx-0">
      <div className="border-2 border-ink bg-paper-light text-ink shadow-[8px_8px_0_var(--forest)]">
        {/* Campaign file header */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b-2 border-ink px-4 py-3.5 sm:px-5">
          <span className="flex items-center gap-2 font-mono text-[0.638rem] font-semibold uppercase tracking-[0.12em] text-tomato">
            <CalendarRange className="size-3.5 shrink-0" aria-hidden="true" />
            Campaign file · Example
          </span>
          <span className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.1em] text-ink/65">
            Holiday Trails Travels
          </span>
        </div>

        {/* What the agent drafted */}
        <div className="px-4 pt-3 sm:px-5 sm:pt-4">
          <dl className="border-t border-ink/15">
            {campaignRows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[4.8rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-ink/10 py-2.5"
              >
                <dt className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.11em] text-ink/65">
                  {row.label}
                </dt>
                <dd className="text-sm font-semibold leading-snug text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Example WhatsApp preview */}
        <div className="mt-4 border-t-2 border-ink bg-paper px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="flex items-center gap-1.5 font-mono text-[0.638rem] font-semibold uppercase tracking-[0.11em] text-ink/70">
              <MessageCircle className="size-3.5 shrink-0 text-tomato" aria-hidden="true" />
              WhatsApp preview
            </span>
            <span className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.1em] text-ink/65">
              Example
            </span>
          </div>

          <div className="mt-3 border border-ink/15 bg-paper-light p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-ink/10 pb-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-forest font-display text-[0.715rem] font-extrabold leading-none text-paper">
                HT
              </span>
              <span className="font-display text-lg font-extrabold uppercase leading-none text-ink">
                Holiday Trails Travels
              </span>
              <span className="ml-auto font-mono text-[0.572rem] font-semibold uppercase tracking-[0.1em] text-ink/65">
                Template · Example
              </span>
            </div>

            {/* Image header of the template: a simple offer card */}
            <div className="mt-3 border-2 border-ink bg-marigold px-3 py-2.5 text-ink">
              <p className="font-mono text-[0.572rem] font-semibold uppercase tracking-[0.12em] text-ink/75">
                Long weekend · 3 nights
              </p>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="font-display text-xl font-extrabold uppercase leading-[0.95] text-ink sm:text-2xl">
                  Hill-station escape
                </p>
                <p className="font-display text-2xl font-extrabold leading-none text-ink sm:text-3xl">₹12,999</p>
              </div>
            </div>

            <p className="mt-2 bg-forest px-3 py-2.5 text-sm leading-snug text-paper">
              Hi Arjun, been a while! This long weekend, a 3-night hill-station escape is ₹12,999 per person at Holiday
              Trails Travels. Reply YES and we&apos;ll hold your seats.
              <span className="mt-1.5 flex items-center justify-end gap-1 font-mono text-[0.605rem] tracking-[0.04em] text-paper/75">
                10:02 am
                <CheckCheck className="size-3.5 shrink-0" aria-hidden="true" />
              </span>
            </p>

            <p className="mt-2 max-w-[92%] border border-ink/15 bg-paper-deep px-3 py-2.5 text-sm leading-snug text-ink">
              Yes please! 2 adults, leaving Friday?
              <span className="mt-1 block text-right font-mono text-[0.605rem] tracking-[0.04em] text-ink/65">
                Arjun · 10:14 am
              </span>
            </p>

            <div className="mt-3 grid grid-cols-3 divide-x divide-ink/15 border-t border-ink/15 pt-2.5">
              {report.map((stat) => (
                <div key={stat.label} className="px-2 text-center first:pl-0 last:pr-0">
                  <p className="font-display text-2xl font-extrabold leading-none text-ink">{stat.value}</p>
                  <p className="mt-1 font-mono text-[0.572rem] font-semibold uppercase tracking-[0.1em] text-ink/65">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Handoff strip */}
        <div className="flex flex-col gap-2.5 border-t-2 border-ink bg-forest px-4 py-3.5 text-paper sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <p className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.12em] text-marigold">
              Reply lands in your WACRM inbox
            </p>
            <p className="mt-1 text-sm leading-snug text-paper/85">Arjun · 2 adults · Friday departure</p>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center gap-1.5 border border-marigold px-2.5 py-1 font-mono text-[0.616rem] font-semibold uppercase tracking-[0.1em] text-marigold">
            <Check className="size-3 shrink-0" aria-hidden="true" />
            Handed to your team
          </span>
        </div>
      </div>

      <figcaption className="sr-only">
        Example campaign file for Holiday Trails Travels. The WhatsApp Marketing Agent drafted a long weekend offer of a
        3-night hill-station escape for ₹12,999 per person for 128 past travellers, which you approved. A WhatsApp
        template preview shows the offer card and message, an example report of 128 sent, 96 read and 7 replied, and a
        reply from Arjun asking about two adults leaving on Friday, which lands in the WACRM inbox for the team. All
        names, numbers and messages are illustrative.
      </figcaption>
    </figure>
  )
}
