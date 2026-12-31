import {
  Check,
  ClipboardCheck,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Star,
} from "lucide-react"

const actions = [
  { label: "Call", Icon: Phone },
  { label: "Directions", Icon: Navigation },
  { label: "Message", Icon: MessageCircle },
]

const checks = [
  "Hours, phone and address confirmed",
  "New photos added to the profile",
  "Latest reviews replied to",
  "Weekend offer posted",
]

export function WacrmGbpArt() {
  return (
    <figure className="relative mx-auto w-full max-w-[440px] pb-4 lg:mx-0">
      {/* Example Google Business Profile listing */}
      <div className="relative -rotate-[1.2deg] border-2 border-ink bg-paper-light p-5 pb-14 text-ink shadow-[8px_8px_0_var(--forest)] sm:p-6 sm:pb-16">
        <span className="absolute -top-3 right-5 rotate-[3deg] border border-tomato bg-paper-light px-2 py-0.5 font-mono text-[0.638rem] font-bold uppercase tracking-[0.12em] text-tomato">
          Example
        </span>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-ink/20 pb-3">
          <span className="flex items-center gap-2 font-mono text-[0.682rem] font-semibold uppercase tracking-[0.13em] text-ink/70">
            <MapPin className="size-3.5 text-tomato" aria-hidden="true" />
            Google Business Profile
          </span>
          <span className="border border-forest px-2 py-0.5 font-mono text-[0.616rem] font-semibold uppercase tracking-[0.12em] text-forest">
            Verified
          </span>
        </div>

        <div className="mt-4 flex items-start gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center border-2 border-ink bg-forest font-display text-xl font-extrabold text-paper">
            IO
          </span>
          <div className="min-w-0">
            <p className="font-display text-2xl font-extrabold uppercase leading-[0.95] sm:text-[1.7rem]">
              Iron &amp; Oak Gym
            </p>
            <p className="mt-1.5 text-sm text-ink/75">Gym · Bandra West, Mumbai</p>
            <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[0.748rem] text-ink/70">
              <Star className="size-3.5 fill-marigold text-marigold" aria-hidden="true" />
              4.9 · 412 reviews
            </p>
          </div>
        </div>

        <p className="mt-4 flex items-center gap-1.5 border-y border-ink/15 py-2.5 font-mono text-[0.66rem] uppercase tracking-[0.1em] text-ink/70">
          <Clock className="size-3.5 text-forest" aria-hidden="true" />
          Open now · Closes 10 pm
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {actions.map(({ label, Icon }) => (
            <span
              key={label}
              className="flex items-center justify-center gap-1.5 border border-ink/25 bg-paper px-2 py-2 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.1em] text-forest"
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Checklist sheet overlapping the listing's bottom edge */}
      <div className="relative z-10 -mt-9 ml-auto w-[90%] rotate-[1.8deg] border-2 border-ink bg-paper p-4 text-ink shadow-[5px_5px_0_var(--marigold)] sm:-mt-11 sm:w-[84%] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-ink/20 pb-2.5">
          <span className="flex items-center gap-1.5 font-mono text-[0.66rem] font-semibold uppercase tracking-[0.13em] text-tomato">
            <ClipboardCheck className="size-3.5" aria-hidden="true" />
            GBP Agent · kept current
          </span>
          <span className="font-mono text-[0.616rem] font-semibold uppercase tracking-[0.12em] text-ink/65">
            Example tasks
          </span>
        </div>
        <ul className="mt-1.5">
          {checks.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 border-b border-ink/10 py-2 text-sm leading-snug text-ink/85 last:border-b-0 last:pb-0.5"
            >
              <span className="flex size-5 shrink-0 items-center justify-center bg-forest text-paper">
                <Check className="size-3" aria-hidden="true" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <figcaption className="sr-only">
        Illustrative example of a Google Business Profile for Iron &amp; Oak Gym with complete details, recent reviews
        and a weekly checklist kept up to date by the GBP Agent.
      </figcaption>
    </figure>
  )
}
