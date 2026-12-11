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

<!-- impeccable:design-map -->
Name: Paddock
Colors: primary: livery-fallback #9aa1b0; secondary: pit-amber #ffb81c; neutral: night-ground #0d0f14; status: gain #3fcf6a; secondary: pit-amber-hover #ffc94d; secondary: amber-ink #1a1405 (+11 more in the sidecar)
Fonts: Barlow Condensed (display, headline, title, title-sm, label, control); Barlow (body, body-sm)
Spacing: s-1 4px, s-2 8px, s-3 12px, s-4 16px, s-6 24px, s-8 32px, s-12 48px, rake 12px, rail 232px
Radius: none 0px
North Star: "The Livery Wall"
Rules:
- The Amber Is Yours Rule. Amber marks something you can press or something that belongs to the player.
- The Livery Contrast Rule. Team colour never touches text without going through the livery maths: on a field it gets `--team-ink`, as text on the ground it is `--team-text`. A near-white team's `--team-text` is a darker second tone of its colour, so its numerals and stat bars do not pass for body text.
- The Colour Is Never Alone Rule. A team colour chip is always next to the team or driver name; gain and loss are always next to a signed number.
- The Leaning Numeral Rule. Positions, round numbers, points and stat values are set in Barlow Condensed italic 800 (positions at 22px (`--text-lg`) in rows, stat values at 34 to 40px).
- The Tabular Rule. Every number that can sit above another number uses tabular figures and aligns right.
- The One Shadow Rule. A shadow means the element floats over the page (a sheet, a menu, a dialog).
- The One Rake Rule. Every slant in the app comes from `--rake`.
Elevation:
- Float: 0 12px 32px rgba(0, 0, 0, 0.5)
Don't:
- Don't use amber for a race win, a fastest lap, a best stat or any other data highlight.
- Don't round corners.
- Don't wrap home sections in bordered, rounded or shadowed cards, and don't nest boxes.
- Don't add a shadow to anything that sits in the page flow.
- Don't introduce a second slant angle or a skew transform.
- Don't convey a team, a gain or a loss by colour alone.
- Don't ship official F1 or team logos, fonts or broadcast assets; real logos only ever come from the user's own git-ignored files.
Do:
- Do take team colour through `liveryFor` (`src/ui/livery.ts`) and use `--team`, `--team-ink` and `--team-text`; never put a raw team hex behind or as text.
- (+6 more)
Map: src/ui/livery.ts
Map: src/data/teamLiveries.ts
Map: src/ui/logoContrast.ts
Map: src/ui/components/ConfirmDialog.tsx
Full: .impeccable/design-full.md (read a section when you need its detail)
