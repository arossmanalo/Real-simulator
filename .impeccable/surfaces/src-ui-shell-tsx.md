---
version: 1
slug: "src-ui-shell-tsx"
primary_target: "src/ui/Shell.tsx"
related_targets: ["src/ui/pages"]
---

# Surface brief: Paddock app shell, landing and home

Scope: the whole web app (landing `/`, new game `/new`, in-game shell `/game/*` with home and every section). Visitor mode: Operate. Audience: one F1 fan playing locally. Job: continue a save, see what's next, run the season, follow the story. Constraints: 360px to desktop, keyboard focus, nothing by colour alone, reduced motion.

## Direction contract

THESIS: The screen wears the livery of whoever it is about. Your team (career or manager), the championship leader (watch mode), or the team or driver you opened. It refuses the category default of a grey dashboard of identical cards with a red accent.

OWN-WORLD: Near-black ink ground (#0d0f14), one panel step (#151925), broadcast white (#f4f5f7). A solid livery field in the current team's colour owns the navigation rail and the big numerals, with ink computed for contrast. Amber (#ffb81c) only on pressable primary actions and on the player's own rows. Barlow Condensed italic 700–800 for numbers and titles, Barlow for body. Slanted slabs cut by one rake token; square corners; no cards, no shadows except menus.

STORY: The visitor sees whose world this is (the livery), what is next (round number and name, monumental), and one primary action (Go to weekend / Answer your offers / Start next season). They read the drivers' tower, their own situation and news, then act.

FIRST VIEWPORT: Desktop: 232px livery rail on the left (wordmark, sections, your driver or team at the foot). Top bar: season and round, Simulate weekend, Run rest of season, primary slanted amber "Go to weekend" at the right. Main left: next-race slab with a 200px italic round number in livery colour, GP name at 60px, circuit facts and track outline. Main right: drivers' tower, 10 rows of 44px with team chips and codes. Phone: livery top bar with a Menu button, the primary action full-width under it, then the slab, then the tower.

FORM: Livery wall (assigned, my grounded list position 7). seed:0b026f4a8b5e2ef6. Raises: next decision always the largest element (from Terminal wayfinding); one --rake token for every slant (from Timetable slide rack); amber only where something can be pressed or is yours (from Warm consumer app); tabular right-aligned numerals everywhere (from Datamatics).

Signature move: the livery wash. The rail and numerals re-colour with a 200ms colour fade when you open a team or driver page and return to your own livery when you leave.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
