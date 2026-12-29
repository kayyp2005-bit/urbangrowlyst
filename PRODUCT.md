# UrbanGrowlyst CRM — Product Truth

## What it is

UrbanGrowlyst is a WhatsApp-first CRM for local businesses and the agencies that
run their messaging. It turns the WhatsApp Business number a shop already uses
into a shared team inbox with a customer book, pipeline, broadcast tools,
automations, AI agents, and an agency console for managing client workspaces.

Core surfaces: `/login`, `/signup`, `/forgot-password`, `/reset-password`, the
dashboard, the shared inbox, contacts, pipelines, broadcasts, automations,
flows, AI agents, notifications, settings, and the agency console.

## Who uses it

- **Primary — local business teams.** Owner-operators and small front-desk
  teams (salons, clinics, tutors, gyms, repair shops, retailers). They are not
  CRM power users. They live in the inbox and contacts list all day, often on
  a phone or a counter laptop, and they want the tool to feel like their shop:
  direct, friendly, a little hand-painted, never corporate-SaaS.
- **Secondary — agency admins.** People who run several client workspaces.
  They need the same shell to frame multiple accounts clearly without making
  the client workspace feel like someone else's back office.

## Brand commitment (binding)

The Urban Growlyst website (`/`, unchanged) is the visual source of truth.

- **Palette:** paper `#f3ebdb`, paper-light `#faf5e9`, paper-deep `#e8ddc8`,
  ink `#1c1913`, forest `#17402f`, forest-deep `#0e2b20`, tomato `#d5482b`,
  tomato-dark `#ab331d`, marigold `#e8ac3a`, mint `#d9e4d5`, line `#d2c4ac`.
- **Type:** Big Shoulders (display, condensed, uppercase for headings/labels of
  record), Karla (body and UI), Spline Sans Mono (eyebrows, labels, counters,
  stamps).
- **Motifs:** 2px ink rules, cream paper with subtle grain, hard offset shadows
  (no soft glassmorphism), rotated stamps, ledger and dot-grid textures,
  signboard colour blocking (forest panels, tomato CTAs, marigold highlights).
- **Voice:** plain-spoken shopkeeper, short sentences, no corporate filler.
  Existing localized UI copy stays as-is.

## Experience principles

1. **Paper first, night press second.** The CRM opens in the cream-paper light
   mode that matches the website. A dark "night press" mode remains available
   for late shifts.
2. **Three house inks, no foreign SaaS accents.** Accent choices are drawn
   from the brand palette: tomato (default), forest, and marigold. Legacy
   violet/cobalt/rose accents are retired.
3. **Brand in the frame, calm in the work.** Sidebar, header, auth, empty
   states, and cards carry the signboard identity; dense data (tables,
   message threads, forms) stays highly legible and loses no density.
4. **Operational parity.** Every existing route, API, auth flow, role check,
   and translation key continues to work. The website and its CSS are not
   touched.
5. **Accessible by default.** Ink-on-paper, paper-on-forest, and paper-on-
   tomato pairings meet WCAG AA for text at their intended sizes; focus rings
   stay visible in both modes.

## Modes and accents

| Mode (`data-mode`) | Name | Surfaces |
| --- | --- | --- |
| `light` (default) | Paper | cream paper, ink text, forest sidebar |
| `dark` | Night press | deep ink-green press, paper text, forest sidebar |

| Accent (`data-theme`) | Primary | Notes |
| --- | --- | --- |
| `tomato` (default) | `#d5482b` | signboard tomato, matches website CTAs |
| `forest` | `#1f4f3b` | calm garden green |
| `marigold` | `#e8ac3a` | market gold, ink foreground |

## What success looks like

- A visitor moving from `urbangrowlyst.in` to `/login` feels one continuous
  brand: same paper, same ink rules, same display type, same warmth.
- Every CRM screen (auth, shell, dashboard, inbox, contacts, pipelines,
  broadcasts, automations, flows, agents, notifications, settings, agency)
  reads as Urban Growlyst, not a reskinned generic SaaS.
- No purple-dominant defaults, no violet/cobalt gradients, no cold slate
  surfaces on primary paths.
- Typecheck, lint, unit tests, and production build pass; visual checks at
  desktop and mobile show no overflow or contrast regressions.
