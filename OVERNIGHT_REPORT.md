# Overnight work report

Everything below is committed and pushed to `main`. Old saves still open and play as before
(they are in Watch mode).

## What you can do now

### 1. Add your own drivers (God mode → "Add a driver")
- Set name, nationality, age, all 9 visible ratings and the hidden ones: **potential**,
  peak age, decline per year, aggression.
- Choose where they start: **junior** (teams may promote them), **free agent**,
  **reserve** at a team, or straight into a **race seat**, replacing someone. The replaced
  driver becomes a free agent.
- Works in every mode. Custom drivers are marked "custom" in driver lists.

### 2. Pick a mode when you start a new game
On the Saves page, the New game form now has a **Mode** choice. The mode is fixed for that
save.
- **Watch**: same as before.
- **Team manager**: you run one team.
- **Career**: you create a driver and race as them.

God mode is available in every mode.

### 3. Team manager mode (new "Team HQ" tab)
- **The board** sets a target each season (where your car should finish) and tracks
  **confidence** and your **reputation**. Finish above target and confidence goes up; below,
  it drops. After your first season, ending a season with confidence under 25 gets you
  **sacked**.
- **Job offers**: when sacked, other teams may offer you a job over the winter (fewer if your
  record is poor). Bigger teams can also approach you while you are employed. Take a job
  any time.
- **Race instructions** for each car: pace (push / balanced / conserve) and pit stops
  (engineers decide / one stop / two stops). They stay in place until you change them.
- **Drivers**:
  - sign any driver for next season (you choose years and salary; they may refuse);
  - buy drivers out of other teams' contracts;
  - release your own drivers for next season (you pay a settlement);
  - swap a reserve or free agent in mid-season.
  The AI no longer touches your team's seats. If you leave a seat empty, the team fills it
  in the winter so the grid stays full.
- **Car development**: pick which area upgrades target (or let engineers decide). Before a
  rules reset you also choose how much effort goes into next year's car.
- **Budget and staff**: spend budget to hire technical staff (faster development) or
  operations staff (pit work).

### 4. Career mode (new "My career" tab)
- Create your driver: name, nationality, age 17–22, talent (Prodigy 95, Strong 89 or Solid 83
  potential). Start in a race seat at one of the four slowest teams, or as a junior.
- **Contract offers** arrive after the last race of each season from teams that rate you
  among their best options. Sign one or turn them down.
- **Race instructions** for your car, as in manager mode.
- **Winter training**: pick one skill to train harder (+2 extra a winter), or all-round.
- The sim never retires your driver for you.

## Decisions I made for you (change any of these if you disagree)
- **Overpaying costs money.** Driver salaries are not part of team budgets anywhere in the
  sim. Any pay you offer above what a driver asks is taken from your budget up front, so
  you can't outbid everyone for free.
- **Buy-outs and releases cost half the remaining salary.** One driver's salary can't
  exceed 40% of your budget, and spending can't take the budget below $60M.
- **Push vs conserve.** Push gives about +3 driver rating, 15% more tyre wear, 40% more crash
  risk and 20% more failure risk; conserve is the reverse.
- **First-season protection.** The board never sacks you after your first season in charge.
- **Board target** = where your car ranks on paper at the start of the season.
- **Career rookies start below their ceiling** by the growth they'd get before age 28, so a
  Prodigy at 18 starts around 75 overall.
- **Starting choice for career mode** is limited to the four slowest teams, because no
  front-runner gives a newcomer a seat.
- **Mode can't be changed later**, as you asked.

## Fixes found while testing
- **Two-stop exploit, and a change to the AI.** Testing showed that telling your cars to
  two-stop earned 20–35% more points than letting the engineers decide. The AI's strategy
  planner only counted lap time, while in the race fresh tyres win places by overtaking. AI
  teams now give each stop a value that grows with how easy the track is to pass on. After
  the change, a forced two-stop scores the same as the engineers' pick.
  - **Side effect, in every mode:** more two-stop races than before, and overtakes per race
    rise from about 52 to 60. Other realism checks barely moved: the dominant team's win
    share went from 64% to 69%, and different winners per season from 5.5 to 5.3.
  - **To undo it:** set `FRESH_TYRE_VALUE` in `src/sim/weekend/tyres.ts` to 0.
- **Pace calls now trade off for real:** push is about +6% points for about +33% DNFs;
  conserve costs almost no points and cuts DNFs by about 10%.
- **Career driver protection:** AI teams can no longer buy your driver out of a contract
  behind your back (better teams make you an offer instead), or tear up a deal you just
  re-signed.
- **Training:** "All-round" did nothing because of rounding. It now adds +1 to your two
  weakest skills. Focused training stops 4 points above your potential.
- **The way back after a sacking:** an out-of-work manager regains some reputation each
  winter, and the two smallest teams will always consider you, so you can't be shut out
  forever.
- **Budget:** releases and mid-season swaps can't take the budget below the $60M floor.

## Your PC ran out of memory during the night (please read)
Around the end of the night, the Windows process **RuntimeBroker** (PID 13512) had taken
**72 GB** of memory, almost certainly a Windows leak. That left too little for anything else,
so tests and lint could no longer start. I didn't kill it because it is a system process
and you were asleep. Restarting the PC, or ending that RuntimeBroker in Task Manager,
fixes it.

### Finished but not committed, because it couldn't be checked
These changes are in your working folder, not in git yet. They passed the type check, but
I couldn't run lint, the tests or a browser check before memory ran out. After a restart,
run `npm run lint` and `npm test`, then commit them if they pass.
- Your own cars are highlighted (amber edge) in results, qualifying, practice and
  standings tables, and always labelled on the live track map.
- The race weekend page has a "Your instructions for the race/sprint" panel, so you can
  change pace and stops right before a session.
- Starting a new season with fewer than 2 drivers signed asks you to confirm first.
- Drivers judge teams by their cars before the first race of a season. Before this, every
  team looked like a backmarker in pre-season, so drivers refused offers they'd accept
  later.
- The saves list shows each save's mode (older saves show "Watch").
- Halfway through a season before a rules change, manager mode posts a reminder to set how
  much effort goes into next year's car.

Files: `src/sim/development.ts`, `src/sim/manager.ts`, `src/sim/valuation.ts`,
`src/sim/valuation.test.ts`, `src/storage/saves.ts`, `src/ui/Shell.tsx`, `src/ui/app.css`,
`src/ui/tokens.css`, `src/ui/player.ts` (new), `src/ui/components/LivePlayback.tsx`,
`src/ui/components/tables.tsx`, `src/ui/pages/SavesPage.tsx`,
`src/ui/pages/StandingsPage.tsx`, `src/ui/pages/WeekendPage.tsx`.

Also: `npm run lint` scans a leftover copy of the project in `.claude/worktrees/weekend-sim`
(left from the session that built the weekend runner). It can be deleted, or added to the
lint ignore list.

## Smaller changes
- A long multi-season test got a 20-second time limit. It was timing out when run
  alongside the new tests; nothing about what it checks changed.
- Team HQ and My career show the latest news about your team or driver.
