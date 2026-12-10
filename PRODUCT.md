# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One person: the owner, playing locally in a desktop or phone browser when bored. They know Formula 1 well (drivers, teams, circuits, sprint formats, superlicences) and want to watch an alternate history unfold, or play inside it as a team principal or as their own driver.

## Product Purpose
Paddock is an F1 season simulator. It starts from a real grid in any year from 2014 to 2026 (real teams, drivers, calendar, sprint weekends and points rules). From round one the AI runs every team: upgrades, contract talks, drops, retirements and new talent, so the sport drifts away from real history. Success is a season that feels like real F1 and a world that is fun to follow for many seasons.

## Positioning
A season-and-career simulator rather than a driving game: the race is computed lap by lap and replayed, and the interest is in the story across seasons (championships, transfers, a driver's rise through F3 and F2).

## Operating Context
- Three modes, fixed per save: Watch (AI runs everything, god mode edits anything), Team manager, Career (your own driver, junior ladder, offers, negotiation, team objectives).
- A session is: open the app, continue a save, simulate a weekend or watch it session by session (practice, qualifying, sprint, race with instant, summary or live playback), read standings and news, deal with offers in the winter.
- Saves live in the browser (IndexedDB) with JSON export and import.

## Capabilities and Constraints
- Vite, React 19, TypeScript strict, zustand, react-router. Pure simulation in `src/sim`, UI in `src/ui`.
- Not deployed; runs on localhost. Must work from 360px phone width to desktop.
- Uses real team and driver names from the season data. No official F1 or team logos, fonts or broadcast assets ship with the app. Teams get original drawn emblems; the user may drop their own logo images into the git-ignored `src/assets/logos/` folder for their local copy.

## Brand Commitments
- Name: Paddock.
- Requested feel (user, 2026-12-10): "Broadcast TV graphics" — bold team-colour bars, big numbers, motion between states.
- Team colours from the season data are real identity material and must be used.

## Evidence on Hand
Only the simulation's own data: seasons, teams and colours, drivers, results, standings, news. No photography. Team emblems are original shapes drawn in code; real logos appear only if the user adds their own files locally. Nothing marketing-like may be invented (no testimonials or claims).

## Product Principles
- The next thing to do is always obvious: continue the save, go to the weekend, answer the offers.
- Make the story legible: who leads, who moved, what just happened.
- The player's own driver or team is always findable at a glance.
- Dense data stays available, but large and readable first.

## Accessibility & Inclusion
Keyboard focus on every control, 44px touch targets on phone, nothing conveyed by colour alone (team colour always paired with a name or code), reduced motion honoured.
