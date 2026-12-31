import { Check, CheckCheck, Inbox, Megaphone, MessageCircle } from "lucide-react"
import { cn } from "@/marketing/lib/utils"
import styles from "../wa-marketing-agent-draft.module.css"

const detailRows = [
  { label: "Occasion", value: "Long weekend · 3 nights" },
  { label: "Offer", value: "Hill-station escape · ₹12,999 per person" },
  { label: "Who", value: "128 past travellers" },
]

export function MarketingHeroArt() {
  return (
    <figure className="relative mx-auto w-full max-w-[470px] pb-2 lg:mr-0">
      {/* Agent tab */}
      <div
        className={cn(
          styles.tag,
          "relative z-20 -mb-3 ml-2 flex w-fit items-center gap-2 border-2 border-ink bg-marigold px-3 py-1.5 text-ink shadow-[3px_3px_0_rgba(0,0,0,0.35)] sm:ml-4",
        )}
      >
        <Megaphone className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="font-mono text-[0.638rem] font-semibold uppercase tracking-[0.1em] sm:text-[0.66rem]">
          WhatsApp Marketing Agent · drafted
        </span>
      </div>

      {/* Example campaign slip */}
      <div
        className={cn(
          styles.slip,
          "relative z-10 border-2 border-ink bg-paper-light text-ink shadow-[7px_7px_0_rgba(0,0,0,0.35)]",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-3 sm:px-5">
          <span className="flex items-center gap-1.5 font-mono text-[0.638rem] font-semibold uppercase tracking-[0.12em] text-tomato">
            <Megaphone className="size-3.5 shrink-0" aria-hidden="true" />
            Campaign slip · Example
          </span>
          <span className="stamp shrink-0 border-forest bg-paper-light text-forest">Approved</span>
        </div>

        <div className="px-4 py-4 sm:px-5 sm:py-5">
          <p className="font-mono text-[0.638rem] uppercase tracking-[0.13em] text-ink/65">Holiday Trails Travels</p>
          <h3 className="mt-1.5 font-display text-[1.7rem] font-extrabold uppercase leading-[0.92] text-ink">
            Long weekend escape
          </h3>

          <dl className="mt-4 border-t border-ink/15">
            {detailRows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[4.6rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-ink/10 py-2"
              >
                <dt className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.11em] text-ink/65">
                  {row.label}
                </dt>
                <dd className="text-sm font-semibold leading-snug text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 font-mono text-[0.616rem] font-semibold uppercase tracking-[0.12em] text-ink/65">
            Message preview
          </p>
          <p className="mt-2 bg-forest px-3.5 py-3 text-sm leading-snug text-paper">
            Hi Arjun, been a while! This long weekend, a 3-night hill-station escape is ₹12,999 per person at Holiday
            Trails Travels. Reply YES and we&apos;ll hold your seats.
            <span className="mt-1.5 block text-right font-mono text-[0.605rem] tracking-[0.04em] text-paper/75">
              10:01 am
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t-2 border-ink px-4 py-3 sm:px-5">
          <span className="flex items-center gap-1.5 font-mono text-[0.616rem] font-semibold uppercase tracking-[0.1em] text-ink/70">
            <Check className="size-3.5 shrink-0 text-forest" aria-hidden="true" />
            Approved by you · 10:01 am
          </span>
          <span className="flex items-center gap-1.5 font-mono text-[0.616rem] font-semibold uppercase tracking-[0.1em] text-forest">
            <CheckCheck className="size-3.5 shrink-0" aria-hidden="true" />
            Sent to 128
          </span>
        </div>
      </div>

      {/* Example reply slip */}
      <div
        className={cn(
          styles.reply,
          "relative z-20 -mt-4 ml-auto w-[93%] border-2 border-ink bg-paper p-4 text-ink shadow-[6px_6px_0_rgba(0,0,0,0.35)] sm:-mt-5 sm:p-5",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="flex items-center gap-1.5 font-mono text-[0.638rem] font-semibold uppercase tracking-[0.12em] text-tomato">
            <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
            Reply · Example
          </span>
          <span className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.12em] text-ink/65">
            10:14 am
          </span>
        </div>

        <p className="mt-3 max-w-[92%] border-2 border-ink/15 bg-paper-light px-3.5 py-2.5 text-sm leading-snug text-ink">
          Yes please! 2 adults, leaving Friday?
          <span className="mt-1 block text-right font-mono text-[0.605rem] tracking-[0.04em] text-ink/65">
            Arjun · 10:14 am
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-ink/15 pt-2.5">
          <span className="flex items-center gap-1.5 font-mono text-[0.616rem] font-semibold uppercase tracking-[0.1em] text-forest">
            <Inbox className="size-3.5 shrink-0" aria-hidden="true" />
            Landed in your WACRM inbox
          </span>
          <span className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.1em] text-ink/65">
            Handed over
          </span>
        </div>
      </div>

      <figcaption className="sr-only">
        Example WhatsApp Marketing Agent campaign slip for Holiday Trails Travels: it drafts a long weekend offer of a 3-night
        hill-station escape for ₹12,999 per person for 128 past travellers, you approve it, and it is sent. An example
        customer, Arjun, replies asking about two adults leaving on Friday, and the reply lands in the WACRM inbox for
        the team. All names, numbers and messages are illustrative.
      </figcaption>
    </figure>
  )
}
