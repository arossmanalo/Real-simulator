---
name: Paddock
description: An F1 season and career simulator dressed as broadcast graphics in the livery of whoever the screen is about.
colors:
  livery-fallback: "#9aa1b0"
  pit-amber: "#ffb81c"
  pit-amber-hover: "#ffc94d"
  amber-ink: "#1a1405"
  amber-wash: "rgba(255, 184, 28, 0.12)"
  scrim: "rgba(5, 6, 10, 0.6)"
  night-ground: "#0d0f14"
  surface: "#121520"
  surface-raised: "#171b27"
  hover: "#1e2331"
  line: "#2a3042"
  line-strong: "#3a4257"
  text-faint: "#7e869b"
  text-dim: "#a5acbd"
  broadcast-white: "#f4f5f7"
  gain: "#3fcf6a"
  loss: "#ff6b5e"
  wet: "#5aa9e6"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, Barlow, sans-serif"
    fontSize: "clamp(96px, 14vw, 200px)"
    fontWeight: 800
    lineHeight: 0.8
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, Barlow, sans-serif"
    fontSize: "52px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, Barlow, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.05
  title-sm:
    fontFamily: "Barlow Condensed, Arial Narrow, Barlow, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.05
  body:
    fontFamily: "Barlow, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Barlow, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Barlow Condensed, Arial Narrow, Barlow, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.08em"
  control:
    fontFamily: "Barlow Condensed, Arial Narrow, Barlow, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    letterSpacing: "0.02em"
rounded:
  none: "0px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-6: "24px"
  s-8: "32px"
  s-12: "48px"
  rake: "12px"
  rail: "232px"
components:
  button-primary:
    backgroundColor: "{colors.pit-amber}"
    textColor: "{colors.amber-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 28px 0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.pit-amber-hover}"
    textColor: "{colors.amber-ink}"
  button-primary-big:
    backgroundColor: "{colors.pit-amber}"
    textColor: "{colors.amber-ink}"
    padding: "0 36px 0 24px"
    height: "56px"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.broadcast-white}"
    typography: "{typography.control}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.broadcast-white}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-dim}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.broadcast-white}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  nav-rail:
    backgroundColor: "{colors.livery-fallback}"
    textColor: "{colors.night-ground}"
    width: "{spacing.rail}"
  nav-item-active:
    backgroundColor: "{colors.night-ground}"
    textColor: "{colors.broadcast-white}"
    height: "44px"
    padding: "4px 24px"
  caption-slab:
    backgroundColor: "{colors.broadcast-white}"
    textColor: "{colors.night-ground}"
    padding: "4px 28px 4px 12px"
  tower-row:
    backgroundColor: "transparent"
    textColor: "{colors.broadcast-white}"
    height: "44px"
    padding: "0 8px"
  tower-row-mine:
    backgroundColor: "{colors.amber-wash}"
    textColor: "{colors.pit-amber}"
  timing-row:
    backgroundColor: "transparent"
    textColor: "{colors.broadcast-white}"
    typography: "{typography.body}"
    height: "44px"
    padding: "4px 12px"
---

# Design System: Paddock

## Overview

**Creative North Star: "The Livery Wall"**

Paddock looks like broadcast TV graphics laid over a night circuit. The ground is a near-black navy. The navigation rail, the big numerals and the status block wear a solid field of the colour of the team the screen is about: the player's team in manager and career saves, the championship leader in watch saves, and the team or driver you opened on those pages. Everything else is broadcast white type on the dark ground, set in condensed italics that lean forward like on-screen timing captions.

The system is dense but loud first. The next decision (the round number, the Grand Prix name, one amber action) is always the largest thing on screen. Standings and timing sit underneath as tight 44px rows with tabular, right-aligned numerals. Structure comes from rules, space and slanted slabs, not from boxes. Corners are square, and every slant cuts at the same angle.

This is a fan's private simulator, not a dashboard product. It rejects the category default of a grey dashboard of identical rounded cards with a red accent. Team colours come from the season data and are the real identity material. No official F1 logos, fonts or broadcast assets are used.

**Key Characteristics:**
- A livery field (`--team`) that changes with the team in focus, with ink computed for contrast.
- One accent, amber, reserved for what you can press and what is yours.
- Barlow Condensed italic 700 and 800 for numerals and titles, Barlow for reading.
- One rake (12px) for every slanted edge. Square corners everywhere.
- Flat. The only shadow belongs to the mobile navigation sheet.
- Tabular, right-aligned numerals in 44px rows.

## Colors

Near-black navy neutrals, one runtime livery colour and one amber accent; status colours only where a value went up, went down or got wet.

### Primary
- **The Livery** (runtime `--team`, fallback Livery Grey #9aa1b0): the colour of the team in focus, set by the shell from the season data. It fills the navigation rail, the mobile top bar, the nav sheet, the landing brand panel, the home "situation" block, the title-clinch banner, the 4px rule above the next-race slab, team caption slabs and the active tab underline. Two derived variables travel with it. `--team-ink` is the text set on the field (Night Ground or Broadcast White, whichever reaches 4.5:1; mid-tone colours that reach neither take white and the field is darkened in steps until it does). `--team-text` is the team colour lifted toward white until it reads at 4.5:1 on Night Ground; it colours the round number, section links, link underlines on hover and stat bars. Both searches are bounded at ten steps (`src/ui/livery.ts`).

### Secondary
- **Pit Amber** (#ffb81c, hover #ffc94d, ink #1a1405): the primary action button, the focus ring, the text caret, checkbox and range accents, text selection, the nav flag that marks a pending decision, and the player's own rows (an Amber Wash background with amber position and name). A "chosen" marker on the new-game mode picker uses it too.

### Neutral
- **Night Ground** (#0d0f14): the page background and the ink on light livery fields.
- **Surface** (#121520): inputs, the session-control strip, hover on timing rows, flat filled blocks such as podium cells.
- **Surface Raised** (#171b27): default (secondary) buttons and the selected mode choice.
- **Hover** (#1e2331): hover fill for buttons and tower rows, and the empty track of stat bars.
- **Line** (#2a3042) and **Line Strong** (#3a4257): rules between sections, table header rules, control borders. Timing-row separators use the step between Surface and Hover (#171b27).
- **Text Faint** (#7e869b): labels, column headers, retired or out-of-points rows.
- **Text Dim** (#a5acbd): secondary copy, metadata, ghost buttons.
- **Broadcast White** (#f4f5f7): body text, caption slabs, the selected segment of a segmented control, and data highlights.

### Status
- **Gain** (#3fcf6a) and **Loss** (#ff6b5e): positions gained and lost, the danger button, the error notice. Always paired with a sign or a word.
- **Wet** (#5aa9e6): the "Wet session" label only.

### Named Rules
**The Amber Is Yours Rule.** Amber marks something you can press or something that belongs to the player. A data highlight (race win, fastest lap, a title count, the best bar in a stat set) is never amber. It is Broadcast White, bold.

**The Livery Contrast Rule.** Team colour never touches text without going through the livery maths: on a field it gets `--team-ink`, as text on the ground it is `--team-text`. A near-white team's `--team-text` is a darker second tone of its colour, so its numerals and stat bars do not pass for body text. Small team chips may use the raw team colour because they are decorative and always sit beside a name or code.

**The Colour Is Never Alone Rule.** A team colour chip is always next to the team or driver name; gain and loss are always next to a signed number.

## Typography

**Display Font:** Barlow Condensed (with Arial Narrow, Barlow, sans-serif), self-hosted via @fontsource: 500, 600, 700, 700 italic, 800 italic.
**Body Font:** Barlow (with Segoe UI, sans-serif), self-hosted via @fontsource: 400, 500, 600.

**Character:** A condensed grotesque leaning forward in heavy italics, like the lower thirds and timing towers of a race broadcast, set over a plain, open body face for anything you have to read.

### Hierarchy
- **Display** (Barlow Condensed italic 800, clamp(96px, 14vw, 200px), line-height 0.8, -0.03em, tabular): the next round number on home, in `--team-text`. 112px on phones.
- **Headline** (Barlow Condensed italic 800, 52px, 1.05, -0.01em): page titles. The Grand Prix name on home scales clamp(40px, 5vw, 64px); the save name on landing clamp(44px, 5vw, 68px); the landing wordmark clamp(72px, 9vw, 132px).
- **Title** (Barlow Condensed italic 700, 32px, 1.05): section headings.
- **Title small** (Barlow Condensed 700, 22px, upright): sub-section headings and form legends.
- **Body** (Barlow 400, 17px, 1.5): running text and table cells. Long copy is capped around 56 to 60ch.
- **Body small** (Barlow 400, 15px): metadata and field labels.
- **Label** (Barlow Condensed 600, 13px, 0.08em, uppercase, Text Faint): stat labels, table column headers, news kinds.
- **Control** (Barlow Condensed 600, 17px, 0.02em): buttons; 700 on primary buttons; 21px on big buttons.

### Named Rules
**The Leaning Numeral Rule.** Positions, round numbers, points and stat values are set in Barlow Condensed italic 800 (positions at 22px (`--text-lg`) in rows, stat values at 34 to 40px). Upright numerals are for running text only.

**The Tabular Rule.** Every number that can sit above another number uses tabular figures and aligns right.

## Layout

A fixed 232px livery rail on the left and a fluid content column capped at 1360px with 32px gutters. A sticky top bar over the content carries the season and round, the weekend controls and the primary amber action at the far right.

The home screen is an uneven two-column split: the next-race slab, the player's situation, the last podium and the news on the left; the drivers' and constructors' towers in a 300 to 400px column on the right. Sections are separated by 32px of space and a rule, never by boxes. Inside pages, a 3:2 split is used for list and detail.

Spacing runs on a 4px base (4, 8, 12, 16, 24, 32, 48). Rows and controls are at least 44px tall; big primary buttons are 56px.

Responsive steps: under 1360px the 3:2 split stacks; under 1100px the home columns stack (towers below); under 960px the rail is replaced by a livery top bar with a Menu button that opens a full-height nav sheet, and the primary action goes full width under it; under 640px the round number shrinks to 112px and sits beside the circuit outline. Landing stacks its livery brand panel above the saves under 860px. Nothing scrolls sideways at 360px except wide timing tables inside their own scroller.

## Elevation & Depth

Flat. Depth comes from the livery field against the dark ground and from three tonal neutral steps (Surface, Surface Raised, Hover), not from shadows. The one shadow sits under the mobile navigation sheet, which genuinely floats over the page with a dimmed backdrop.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5)`): the mobile nav sheet only.

### Named Rules
**The One Shadow Rule.** A shadow means the element floats over the page (a sheet, a menu, a dialog). Nothing that sits in the flow casts one.

## Shapes

Square corners everywhere: buttons, inputs, slabs, rows, bars (0px). The one recurring silhouette is the raked slab: a block whose trailing edge is cut by a 12px diagonal (`clip-path: polygon(0 0, 100% 0, calc(100% - var(--rake)) 100%, 0 100%)`), with the same 12px added to its right padding so text clears the cut. It shapes the primary button, caption slabs and the active rail item. Team chips are thin vertical bars (6px wide, 22 to 24px tall) rather than dots.

### Named Rules
**The One Rake Rule.** Every slant in the app comes from `--rake`. Never introduce a second angle or a skew transform.

## Components

### Buttons
Condensed, square and quick: they read like on-screen control tags.
- **Shape:** square (0px), at least 44px tall.
- **Primary:** Pit Amber fill, Amber Ink text, weight 700, raked trailing edge. One per screen region: the next decision (Go to weekend, Answer your offers, Start next season, Continue).
- **Secondary:** Surface Raised fill, 1px Line Strong border, Broadcast White text. Hover moves to the Hover fill and a Text Faint border.
- **Ghost:** transparent, Text Dim; hover fills with Hover and turns white. Danger variants use Loss for text.
- **Big:** 56px tall, 21px text, 24px side padding, for landing and home actions.
- **On a livery field:** buttons go transparent with a border of `--team-ink` at 40%, and fill with `--team-ink` at 12% on hover. Inside the home situation block, buttons are Night Ground fills with white text.
- **Focus / active:** 2px Pit Amber outline, 2px offset; pressed buttons drop 1px.

### Segmented control and tabs
- **Segmented:** a 1px Line Strong frame; the selected segment is Broadcast White with Night Ground text.
- **Tabs:** 19px condensed text over a rule; the selected tab gets a 3px livery underline.

### Inputs / Fields
- **Style:** Surface fill, 1px Line Strong border, square, 44px, amber caret. Hover lifts the border to Text Faint.
- **Focus:** the shared 2px amber ring.
- **Labels:** Body small in Text Dim above the field.

### Navigation
- **Rail:** 232px, full height, sticky, filled with the livery. Wordmark "PADDOCK" in Barlow Condensed italic 800. Items are 19px condensed 600, 44px tall, `--team-ink` text; hover tints with `--team-ink` at 12%. The active item is a raked Night Ground slab with white text that cuts out of the livery. A pending decision shows an amber flag at the right of its item. The foot names the player's driver or team.
- **Livery change:** opening a team or driver page re-colours the rail; leaving returns it. The change is a 200ms ease-out background and colour transition.
- **Mobile:** a livery top bar with the wordmark and Menu; the menu is a full-height livery sheet (min(320px, 86vw)) with 48px items.

### Timing tables
- **Rows:** 44px, 1px separators, 17px body text with tabular figures. Numeric columns align right.
- **Header:** Label style, Text Faint, over a 1px Line rule.
- **Position cell:** Barlow Condensed italic 800, 20px, right aligned.
- **States:** hover fills Surface; the player's row gets Amber Wash and amber position and name; retired rows go Text Faint; a data highlight is white bold.

### Standings tower
The home screen's signature list. Grid of position, team chip, name (with a small dim code or team), points. 44px rows, italic 800 positions, bold points, right aligned. The player's row uses Amber Wash. A thin split separates the top ten from the player's row when the player is lower down.

### Caption slab
A broadcast caption: Broadcast White fill, Night Ground text, 15px condensed 700 uppercase with 0.06em tracking, raked trailing edge. The team variant uses the livery field and `--team-ink`. Used for one status line (for example the weekend status under the GP name).

### Livery block
A solid livery field with 24px padding and `--team-ink` text: the home "situation" (the player's standing, stats and next action), the promotion alert and the title-clinch banner. Labels and dim text inside inherit the ink at 85% opacity. It has no border, radius or shadow.

### Race numbers
A driver's number is painted in their team's livery (`src/data/teamLiveries.ts`, keyed by team id and the season the look started): a base fill, a thick trim outline drawn under the fill, and an optional stripe cut with the rake. Flat only: no bevels, gradients, glows or shadows. Either the base or the trim reaches 3:1 on the ground. It sits small in the No column of timing tables and large beside the name on a driver page and in the career number picker.

### Team emblems
Each team has its own outline shape (no two teams on one grid share one) filled with its livery field, edged in its number trim and carrying a one- or two-letter monogram. The emblem always sits beside the team name and is hidden from screen readers. A logo image at `src/assets/logos/<team id>.svg|png|webp|jpg` replaces the drawn emblem, shown with no plate in a 48px-wide box (160px on a team page); on load a white box around it is cut out and, if it is mostly dark, its near-black and dark grey parts turn Broadcast White while its colours stay (`src/ui/logoContrast.ts`); `<team id>-<first season>` names a logo for one era of the team; that folder is git-ignored and nothing in it is published.

### Confirm dialog
Asks before deleting a save or starting a season with warnings, instead of the browser's confirm box (`src/ui/components/ConfirmDialog.tsx`). A Surface Raised panel up to 480px wide with the 4px livery rule on top and the float shadow, a Barlow Condensed italic title, dim body text, then the action and the safe choice. A destructive action fills Loss red with ground-coloured text. Focus starts on the safe choice, and Escape answers it.

### Stat bars
A label, an 8px bar on the Hover track and a tabular value. Bars fill with `--team-text`; the best value in the set fills Broadcast White.

## Do's and Don'ts

### Do:
- **Do** take team colour through `liveryFor` (`src/ui/livery.ts`) and use `--team`, `--team-ink` and `--team-text`; never put a raw team hex behind or as text.
- **Do** keep amber for pressable actions, the focus ring and the player's own rows; mark data highlights with Broadcast White at weight 600.
- **Do** cut every slant with `--rake` (12px) and add the same 12px to the padding on the cut side.
- **Do** separate home sections with space (32px) and rules (1px Line, or the 4px livery rule over the next race).
- **Do** set positions, points and round numbers in Barlow Condensed italic 800 with tabular figures, right aligned.
- **Do** keep rows and controls at least 44px tall and pair every team colour with a name or code.
- **Do** keep motion to 200ms ease-out colour transitions, and let `prefers-reduced-motion` switch them off.

### Don't:
- **Don't** use amber for a race win, a fastest lap, a best stat or any other data highlight.
- **Don't** round corners. The radius is 0.
- **Don't** wrap home sections in bordered, rounded or shadowed cards, and don't nest boxes.
- **Don't** add a shadow to anything that sits in the page flow.
- **Don't** introduce a second slant angle or a skew transform.
- **Don't** convey a team, a gain or a loss by colour alone.
- **Don't** ship official F1 or team logos, fonts or broadcast assets; real logos only ever come from the user's own git-ignored files.
