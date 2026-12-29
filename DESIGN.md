---
name: UrbanGrowlyst CRM
description: Counter Ledger — a print-shop CRM on cream paper, forest ink, tomato and marigold for local businesses.
colors:
  paper: "#f3ebdb"
  paper-light: "#faf5e9"
  paper-deep: "#e8ddc8"
  ink: "#1c1913"
  ink-muted: "#635a4b"
  rule: "#d2c4ac"
  forest: "#17402f"
  forest-deep: "#0e2b20"
  tomato: "#d5482b"
  primary: "#c54125"
  primary-hover: "#ab331d"
  primary-ink: "#9a3320"
  primary-night: "#f1967f"
  marigold: "#e8ac3a"
  marigold-ink: "#6f5210"
  mint: "#d9e4d5"
  forest-accent: "#1f5c43"
  harbour: "#2a6f7f"
  plum: "#7a4a63"
  destructive: "#b3261e"
  status-good: "#2f7a52"
  status-warning: "#8a5f0c"
  status-serious: "#b04a22"
  status-critical: "#b3261e"
  night-background: "#111a15"
  night-card: "#17241d"
  night-card-raised: "#1c2b23"
  night-muted: "#aaa493"
  night-rule: "#2e4236"
  night-sidebar: "#0a1410"
  night-destructive: "#f07a68"
  night-good: "#6cc493"
  night-warning: "#e8ac3a"
  night-serious: "#ef9366"
  night-critical: "#f07a68"
typography:
  display:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "0.012em"
  page-title:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.02em"
  section-title:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0.02em"
  body:
    fontFamily: "Karla, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  body-lg:
    fontFamily: "Karla, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Spline Sans Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.16em"
  badge:
    fontFamily: "Spline Sans Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.625rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.08em"
  micro:
    fontFamily: "Spline Sans Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "9px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.08em"
  micro-label:
    fontFamily: "Spline Sans Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.5rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.3em"
  caption:
    fontFamily: "Spline Sans Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.1em"
  meta:
    fontFamily: "Karla, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  button-sm:
    fontFamily: "Karla, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 800
    lineHeight: 0.85
    letterSpacing: "0.01em"
  stat:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.02em"
  stat-lg:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "1.8rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  kpi-xl:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "2.15rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  display-xl:
    fontFamily: "Big Shoulders, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "2.35rem"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "0.015em"
rounded:
  xs: "2px"
  sm: "2.4px"
  md: "3.2px"
  lg: "4px"
  xl: "5.6px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper-light}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "32px"
  button-destructive:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.destructive}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "32px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "32px"
  card:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "16px"
  input:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "4px 10px"
    height: "32px"
  badge:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper-light}"
    typography: "{typography.badge}"
    rounded: "{rounded.xs}"
    padding: "2px 6px"
    height: "20px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "36px"
  nav-item-active:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.paper-light}"
    rounded: "{rounded.lg}"
---

# Design System: UrbanGrowlyst CRM

## Overview

**Creative North Star: "Counter Ledger"**

The CRM is the working ledger of a neighbourhood business — the cream counter, the
till book, the rubber stamp and the ink pad. Every screen sits on warm paper
(`#f3ebdb`) with ink text (`#1c1913`), and a forest-green sidebar (`#0e2b20`) holds
the navigation like the counter's dark painted frame. Tomato, marigold and forest
are the only three house inks; nothing neon or app-generic is allowed in.

Surfaces are flat paper cards with crisp 4px corners, 2px ink rules and hard,
unblurred offset shadows — never soft glass or blurred floating panels. Big
Shoulders carries every page title in loud condensed caps; Karla carries the
reading and form text; Spline Sans Mono whispers uppercase labels, table headers,
badges and status chips. A fine paper grain sits over the whole CRM surface.

The default mode is light ("Paper"). Dark mode ("Night press") is an optional
ink-green evening edition with the same structure and accents lifted one step
lighter for contrast. The public marketing site is a separate visual world and
must not be restyled from here.

**Key Characteristics:**
- Warm cream paper ground, ink-black type, forest-green sidebar in both modes.
- Three house accent inks — tomato (default), forest, marigold — no other accents.
- Flat cards with 2px ink borders and hard 2–3px offset shadows, no blur.
- Big Shoulders condensed uppercase display type; mono uppercase labels/badges.
- Print-shop details: stamps, ledger rules, dot fields, paper grain.

## Colors

A warm, ink-on-paper palette: cream stocks, near-black ink, and three pigment accents.

### Primary
- **Tomato Press** (`#c54125`): the default interactive ink. Used for primary
  buttons, active menu marks, links/chips via its text-safe pair. One step deeper
  than the website's brand tomato (`#d5482b`) so paper-light button labels clear
  4.5:1. Hover deepens to `#ab331d`.
- **Forest Ink** (`#17402f`) and **Forest Deep** (`#0e2b20`): the second accent
  and the permanent sidebar surface in both modes.

### Secondary
- **Marigold** (`#e8ac3a`): the stamp ink — owner/admin chips, unread counters,
  active-tab indicators on the sidebar, highlight marks. Never used for long body
  text on paper; its text-safe form is `#6f5210`.

### Tertiary
- **Mint** (`#d9e4d5`): soft success/nurture fills and selected rows.
- **Support accents for charts and pipeline stages**: harbour `#2a6f7f`, plum
  `#7a4a63`, forest accent `#1f5c43`, sage tones, burnt orange `#b04a22` - all
  pulled from the legacy palette remap (see rules).

### Neutral
- **Paper** (`#f3ebdb`): the app background in Paper mode.
- **Paper Light** (`#faf5e9`): cards, popovers, inputs, sheets.
- **Paper Deep** (`#e8ddc8`): secondary buttons, wells, hover fills.
- **Ink** (`#1c1913`): all primary text and 2px structural rules.
- **Ink Muted** (`#635a4b`): helper copy, placeholders, table meta.
- **Rule** (`#d2c4ac`): hairline dividers and default borders.
- **Night press family** (dark mode only): background `#111a15`, card `#17241d`,
  raised card `#1c2b23`, border `#2e4236`, muted text `#aaa493`, sidebar `#0a1410`.

### Status
- Paper mode: good `#2f7a52`, warning `#8a5f0c`, serious `#b04a22`, critical /
  destructive `#b3261e`.
- Night press: good `#6cc493`, warning `#e8ac3a`, serious `#ef9366`, critical /
  destructive `#f07a68`.

### Named Rules
**The Three-Ink Rule.** Only tomato, forest and marigold act as accents. Legacy
Tailwind hues (amber, red, emerald, blue, violet, slate…) are remapped to these
inks and their harbour/plum/sage neighbours in `globals.css`; never introduce a raw
stock Tailwind colour on a CRM surface.

**The Text-Safe Accent Rule.** Accent-coloured words and links on paper use
`primary-text` (deep ink variants), not the raw fill colour. The raw `primary`
fill is reserved for solid surfaces (buttons, bubbles, badges) with their paired
foreground.

**The Paper-First Rule.** Paper is the default mode and the design reference.
Night press is a faithful re-inking of the same layout, never a separate theme.

## Typography

**Display Font:** Big Shoulders (with Arial Narrow fallback)
**Body Font:** Karla (with system sans fallback)
**Label/Mono Font:** Spline Sans Mono (with ui-monospace fallback)

**Character:** A letterpress poster voice over a friendly workhorse. Big Shoulders
is always uppercase and tight-leading; Karla stays warm and highly legible at 13–16px;
Spline Sans Mono is always uppercase, tracked out, and kept to short labels, badges,
table headers and metadata.

### Hierarchy
- **Display XL** (800, 2.35rem, line-height 0.92): auth-screen hero headings on `sm+`.
- **KPI XL** (800, 2.15rem, line-height 1): the single loud dashboard KPI figure.
- **Display** (800, 2rem / 32px, line-height 0.98): every `h1` inside the CRM shell
  and the header's app title, uppercase, ink.
- **Stat Large** (800, 1.8rem, line-height 1): agency-account summary totals.
- **Headline** (800, 1.7rem, line-height 1): page and settings-panel headings,
  the mobile header title.
- **Stat** (800, 1.6rem, line-height 1): attention-row counts.
- **Headline** (800, 1.5rem, line-height 1): section and dialog titles.
- **Title** (800, 1.35rem, line-height 0.85): sidebar brand wordmark.
- **Title** (800, 1.125-1.25rem, line-height 1.05): card titles, KPI labels in
  display-face when loud, otherwise mono.
- **Body** (400, 0.875rem / 1rem, line-height 1.5): forms, tables, messages.
- **Meta** (400, 13px, line-height 1.5): flow description fields and dense helper copy.
- **Button Small** (700, 0.8rem): `sm` button labels.
- **Label** (600 mono, 0.625-0.6875rem, tracking 0.08-0.16em, uppercase): badges,
  pills, stat captions, sidebar group labels, field/table headers.
- **Micro** (600 mono, 9px, tracking 0.08-0.12em, uppercase): sidebar role chips and
  in-card status marks.
- **Micro Label** (600 mono, 0.5rem, tracking 0.3em, uppercase): logo sub-label only.
- **Caption** (600 mono, 0.75rem, tracking 0.1em, uppercase): marketing-site ghost
  links, inherited unchanged from the public website.

### Named Rules
**The Mono Whisper Rule.** Mono type never shouts: it appears uppercase at 10–11px
with 0.08–0.16em tracking, or as short ID/code fragments. Never set paragraphs in mono.

**The Poster Title Rule.** Page-level headings use Big Shoulders uppercase; cards
inside a page use mono labels or Karla titles so only one voice shouts per screen.

## Layout

- **Shell:** fixed 240px forest sidebar on `lg+`; off-canvas sheet drawer on mobile.
  Top header bar (56px) carries the page title in Big Shoulders, mode toggle and
  profile. Main content scrolls in a padded column (`p-4 md:p-6`, max rhythm 24px).
- **Page rhythm:** vertical stacks use 24px gaps (`space-y-6`); cards use 16px padding;
  grids collapse from 2–4 columns to one column below `sm`/`lg`.
- **Grid usage:** dashboards and stat strips use equal-height cards; settings use a
  sticky 200px left rail beside a single 640–720px form column.
- **Inbox:** three-pane desktop (conversation list 300px, thread fluid, contact
  sidebar 280px) collapsing to list→thread→contact sheets on narrow screens.
- **Breakpoints:** Tailwind defaults (`sm` 640px, `md` 768px, `lg` 1024px, `lg` also
  switches the settings rail and sidebar from stacked/horizontal to columns).
- **No horizontal overflow** at 390px or 1440px; wide tables scroll inside their
  own bordered wrapper.

## Elevation & Depth

Flat paper with letterpress hard shadows. There is no blur-based elevation in the
CRM: depth is conveyed by 2px ink borders, tonal paper steps (paper → paper-light →
paper-deep), and solid offset shadows that read as stacked printed sheets. Only
overlays (dialog, sheet, dropdown, popover) sit above content, using the panel
shadow. The modal scrim is ink at 45% opacity, with no backdrop blur.

### Shadow Vocabulary
- **Card / resting shadow** (`box-shadow: 3px 3px 0 0 var(--crm-shadow)` — ink at
  14% in Paper, black at 50% in Night press): cards, media tiles, list rows.
- **Button shadow** (`box-shadow: 2px 2px 0 0 var(--crm-shadow-strong)`, ink at 90%):
  primary and secondary buttons; grows to `3px 3px` on hover while the button lifts 1px.
- **Panel shadow** (`box-shadow: 6px 6px 0 0 var(--crm-panel-shadow)`): dialogs,
  sheets, dropdowns, popovers, toasts.
- **Focus ring**: 2px ring in `--ring` at 40% plus a colour-matched border shift; no glow.

### Named Rules
**The Hard Shadow Rule.** Shadows are solid offsets (0 blur, 0 spread). Never apply
blurred or coloured-glow shadows in the CRM; a surface is either flat or hard-offset.

**The Press On Click Rule.** Buttons translate `1px, 1px` on active while their
shadow compresses; nothing bounces or scales.

## Shapes

Crisp, trim-sized corners: base radius `0.25rem` (4px) on cards, buttons, inputs,
dialogs and sheets; badges and stamps snap to 2px. Pills (`rounded-full`) are
reserved for avatars, status dots, counters and toggle knobs. Thick 2px borders
(ink or `foreground/20`) define cards, inputs, dialogs and buttons; hairlines
(`border`, rule `#d2c4ac`) separate content inside cards and tables. Signature
motifs: rotated double-border `.crm-stamp`, dotted `.crm-dot-field` on forest, ledger
row lines and cut rules.

## Components

### Buttons
- **Shape:** crisp corners (4px), 2px border, bold Karla 14px label, height 32px default.
- **Primary:** tomato fill, paper-light text, ink border, 2px hard ink shadow; lifts
  1px on hover with a 3px shadow and `#ab331d` fill; presses down 1px on click.
- **Outline:** paper-light fill, ink text, `foreground/30` border that turns full ink
  on hover over a paper-deep fill.
- **Secondary:** paper-deep fill, ink text, ink border, hard shadow.
- **Destructive:** soft destructive tint (`destructive/10`) with destructive border
  and text — never a saturated red slab.
- **Ghost / Link:** transparent with hover fill, or tomato-text underline links.
- **Sizes:** xs 24px, sm 28px, default 32px, lg 40px, square icons 24/28/32/40px;
  disabled drops to 50% opacity and loses its shadow.

### Badges & Pills
- **Style:** 20px tall, 2px radius, mono 10px semibold uppercase, 0.08em tracking,
  1px border. Default is solid tomato with paper text; soft variants use 10–20%
  accent tint with text-safe accent text and matching border.
- **Status pills:** tomate/forest/marigold/status tokens drive their tone; legacy
  colour maps (broadcast status, template status, role meta) resolve to brand inks.

### Cards / Containers
- **Corner Style:** 4px radius.
- **Background:** paper-light in Paper; `#17241d` in Night press.
- **Shadow Strategy:** hard 3px card shadow; rows nested inside a card use borders
  instead of extra shadows.
- **Border:** 1px `foreground/20` by default; listing tables and key panels step up
  to 2px `foreground/85` with a 3px hard shadow.
- **Internal Padding:** 16px (`p-4`), 12px in compact tiles.

### Inputs / Fields
- **Style:** 32px tall, paper-light fill, 2px `--input` border, 4px radius, 14px Karla,
  muted placeholder.
- **Focus:** border switches to `--ring` with a 2px 30%-opacity ring; invalid fields
  take a destructive border plus ring.
- **Selects / textareas:** same paper fill and 2px border; textareas grow to 4+ rows.

### Navigation
- **Sidebar:** forest-deep in both modes with a faint paper dot field; brand lockup
  at top (stamp mark + Urban Growlyst wordmark); icon + label links in paper at 88%
  opacity, mono section labels, small mono role chips (BETA, ADMIN) in marigold.
  Active item gets a `bg-white/10` fill, paper-light text and a 3px marigold left
  bar; hover uses a lighter white overlay. Unread counts are marigold squares;
  online chat status is a small dot.
- **Header:** paper bar with a 2px ink bottom rule; page title in Big Shoulders
  uppercase 32px (truncates on mobile), mode toggle button and profile chip.
- **Settings rail:** mono group labels over a vertical list; the active item is a
  paper-light card with a 2px ink border and 3px hard shadow.

### Signature Components
- **KPI tile:** paper card with mono uppercase caption and a Big Shoulders or Karla
  numeric value; optional accent delta chip.
- **Message bubble:** inbound = paper-light card with 2px ink border and hard
  shadow; outbound = solid tomato fill with paper-light text and a crisp tail
  corner (3px). Timestamps sit inside at 60–70% opacity.
- **Stage colour swatches:** brand hexes only — harbour, marigold, tomato, plum,
  forest.

## Do's and Don'ts

### Do:
- **Do** keep Paper (light) as the default mode and design every screen there first.
- **Do** use 2px ink borders and hard offset shadows for cards and primary buttons.
- **Do** set page titles in Big Shoulders uppercase and labels/badges in tracked
  Spline Sans Mono uppercase.
- **Do** use `status-warning` / `status-good` / `destructive` tinted panels for
  inline alerts (10% fill, 50% border, ink text, coloured icon) instead of dark
  translucent slabs.
- **Do** keep the website's `#d5482b` tomato and `#e8ac3a` marigold as the brand
  anchors; interactive values are derived from them.
- **Do** preserve focus rings on every interactive control and keep 390px layouts
  free of horizontal overflow.

### Don't:
- **Don't** edit or restyle anything under the marketing site (`src/marketing`,
  `.marketing-site`) from the CRM design system.
- **Don't** use blurred drop shadows, glassmorphism, large radii (≥12px) or generic
  SaaS purple/indigo accents.
- **Don't** put raw tomato text on paper for links or labels — use `primary-text`.
- **Don't** use solid `bg-red-600 text-white` destructive CTAs; use the soft
  destructive variant or `bg-destructive` with a mode-safe foreground.
- **Don't** remove legacy theme ids or rewrite `data-mode` values — internal ids
  stay `light`/`dark` and `tomato`/`forest`/`marigold`, only labels change.
- **Don't** add new accent hues without first confirming they belong to the
  palette; legacy Tailwind hues are remapped, never used raw.
