import { Container, Eyebrow } from "@/marketing/components/shared/section-heading"
import { MarketingExampleArt } from "./marketing-example-art"
import { MarketingReveal } from "./marketing-reveal"

const exampleNotes = [
  {
    num: "01",
    label: "The moment",
    title: "A long weekend is coming.",
    text: "The long weekend is a few weeks away and 128 past travellers have not booked a trip in months. The agent has a reason to message.",
  },
  {
    num: "02",
    label: "The draft",
    title: "A simple offer, in your voice.",
    text: "A 3-night hill-station escape for ₹12,999 per person, written from the agency's own packages and sent as a Meta-approved template.",
  },
  {
    num: "03",
    label: "The reply",
    title: "Arjun asks about Friday.",
    text: "His reply lands in the WACRM inbox, ready for your team or the WhatsApp Agent to answer, qualify and book.",
  },
]

export function ExampleSection() {
  return (
    <section
      id="example"
      aria-labelledby="example-title"
      className="relative scroll-mt-20 overflow-hidden border-b-2 border-ink bg-paper py-16 sm:py-24 lg:scroll-mt-28"
    >
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-40" aria-hidden="true" />
      <Container className="relative grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <MarketingReveal>
          <Eyebrow>Example campaign</Eyebrow>
          <h1
            id="example-title"
            className="mt-4 font-display text-[clamp(2.5rem,5vw,4.1rem)] font-extrabold uppercase leading-[0.92] text-ink"
          >
            One occasion.
            <br />
            One offer.
            <br />
            <span className="text-tomato">Sent and answered.</span>
          </h1>
          <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">
            Here is a made-up tours and travel agency campaign, from the agent spotting a long weekend to a traveller
            replying. Names, numbers and messages are illustrative.
          </p>

          <ol className="mt-8 border-t-2 border-ink/15">
            {exampleNotes.map((note) => (
              <li
                key={note.num}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 border-b border-ink/15 py-4"
              >
                <span
                  className="font-display text-2xl font-extrabold leading-none text-tomato"
                  aria-hidden="true"
                >
                  {note.num}
                </span>
                <div>
                  <p className="label text-tomato-dark">{note.label}</p>
                  <h2 className="mt-2 font-display text-xl font-extrabold uppercase leading-none text-ink">
                    {note.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{note.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </MarketingReveal>

        <MarketingReveal delay={0.08}>
          <MarketingExampleArt />
        </MarketingReveal>
      </Container>
    </section>
  )
}
