# WACRM: board review

**Vote: 2 fund if, 1 pass · Average score: 4.3 / 10**

| Lens | Score | Vote | One-line reason |
| --- | ---: | --- | --- |
| Offers | 5/10 | FUND IF | Real pain and both products exist, but self-serve effort, no proof, commodity positioning. |
| Monopoly | 3/10 | PASS | Sensible narrow beachhead and working products, but no shown 10x advantage and no distribution channel. |
| Product | 5/10 | FUND IF | Two real products and a clear job underneath, held back by two-product scope and an unproven first five minutes. |

Source memos: `founder/board/offers.md`, `founder/board/monopoly.md`,
`founder/board/product.md`.

## Risks more than one member raised (these go first)

1. **Self-serve asks too much of a local SMB owner.** Offers and Product both say
   a salon, gym or café owner will not connect a Google Business Profile, connect
   a WhatsApp Business number, teach the AI and trust it in front of a paying
   customer without help. They stall at setup or run it badly, and nothing in the
   brief shows otherwise.
2. **The buyer and the promise are too broad.** "Mumbai SMBs" is four different
   verticals and two products with a wide feature list. Offers says one message
   lands sharply with none; Product says there is no single one thing and the
   pitch needs a "two step process" to explain; Monopoly says the slice must be
   narrower than "Mumbai SMBs" before it can be dominated.
3. **No proof and no shown advantage.** Nothing shows the AI replies sound like
   the business, book customers, or are 10x better than the alternative. Offers:
   without proof or a guarantee, price is the only reason to choose. Monopoly:
   features are not superiority, and a price edge gets competed away.
4. **Distribution is a hope, not a channel.** "Customers find it online" assumes
   Mumbai SMBs will discover and self-serve a CRM. Monopoly calls distribution
   half the business; Offers asks what it costs to acquire a customer and whether
   the monthly price survives it.

Raised by one member, still unresolved:
- **Own the seams** (Product): one wrong price, a missed booking or a failed human
  handoff loses a customer; the brief says nothing about escalation, testing or
  fallback. (See WACRM's AI fallback, human handoff and approval queue in the
  product repos: present, but unproven with real buyers.)
- **Durability** (Monopoly): the product depends on Google Business Profile and
  WhatsApp Business APIs whose rules, pricing or access can change outside the
  founder's control.

## The board's disagreement

- **Is the two-product bundle an asset or a liability?** Offers and Monopoly see
  one complete story ("Google finds you, WhatsApp answers and follows up") that
  is stronger than either tool alone. Product says the two-product scope is the
  main thing to cut until one promise is clear. The chair leaves this open: the
  bundle is the pitch, so the panel and competitor work should test whether
  buyers actually want both halves together. The board does not recommend
  deleting the second product before that test.

## Conditions: merged checklist for the rest of the pack

### A. Narrow the buyer and the promise
- [ ] Pick **one vertical** (salon, gym, clinic or café, not all four) and one
      area of Mumbai; define what share of it would count as dominance in 12
      months. → `founder-consumer`, `founder-competitors`
- [ ] Write the promise in **one sentence** without "AI", "CRM" or "automation"
      (the one outcome the buyer wants, e.g. every Google enquiry answered on
      WhatsApp and turned into a booking). Cut or hide everything that does not
      directly deliver it. → `founder-offer`, `founder-marketing`
- [ ] Show **one measured 10x gap** on a metric buyers care about, against a
      verified rival alternative and its price. → `founder-competitors`

### B. Prove demand, price and buyer behaviour
- [ ] What competitors charge local SMBs for WhatsApp tools and Google profile
      help, and what these businesses already buy. → `founder-competitors`
- [ ] Willingness to pay at ₹2,000–4,999/month and **above ₹4,999**; would a
      clinic pay double, and what would have to be in the offer? → `founder-consumer`,
      `founder-pricing`
- [ ] Confirm whether these owners will **self-serve** or need done-for-you
      onboarding. → `founder-consumer`

### C. Fix the first five minutes and the seams
- [ ] Either a non-technical Mumbai owner gets live and receives a correct first
      AI-handled enquiry **unaided**, or setup is sold as a **done-for-you service**
      for the first clients and priced in. Do not scale until one is demonstrated.
      → `founder-offer`, `founder-cfo`
- [ ] Replace self-serve setup with done-for-you onboarding for the first clients:
      connect the accounts and deliver a live result, then test self-serve later.
      → `founder-offer`, `founder-ops`
- [ ] Assign clear responsibility for Google and WhatsApp connections, AI
      uncertainty and human handoff, with an owner-visible log and alerts.
      → `founder-ops`
- [ ] Run a **paid pilot** with a few clients under a real guarantee; document the
      before/after as proof before scaling. → `founder-launch`

### D. Get the numbers and a channel
- [ ] Cost to serve one client (WhatsApp Business API fees, AI usage, Google API
      costs, hosting), CAC, and one repeatable channel with a CAC the monthly
      price can carry. → `founder-cfo`, `founder-marketing`
- [ ] Test a price above ₹4,999 against the value; price should not be the only
      reason to choose. → `founder-pricing`, `founder-cfo`

## The strongest version of this business the board can see

One vertical, one patch of Mumbai, one sentence: a **missed-enquiry recovery
system** for (say) dental clinics in Bandra — GBP Agent turns Google searches
and profile visits into WhatsApp enquiries, and WACRM answers every one in
seconds, books the appointment, follows up and hands over to a human when
unsure. The first cohort is onboarded done-for-you, proven with a paid pilot
and a real guarantee, and priced above the ₹2,000–4,999 band the founder first
had in mind. That is narrower and more service-heavy than the pitch of a
low-cost, self-serve, two-product SaaS for all Mumbai SMBs; the board believes
that narrowing is what makes the same two products worth more, not less.

## Open questions (do not invent answers)

- Size of the target slice in Mumbai and the share that means dominance.
- Competitor set, prices and the rival alternative on the 10x metric.
- Cost to acquire a customer, channel, and cost to serve one client.
- Whether a clinic (or the chosen vertical) would pay double, and what the offer
  must include for that to be obvious.
- Founder's time and cash runway, and the current traction (users, pilots,
  revenue).

---

## Where the pack goes next

```
board -> competitors -> consumer -> pricing -> offer -> cfo -> marketing -> brand -> ops -> launch -> plan
```

Next: `founder-competitors` to see who is already in this market and at what
price, or `founder-consumer` to put the pitch in front of simulated Mumbai SMB
buyers.
