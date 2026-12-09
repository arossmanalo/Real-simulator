import { idealLapTime } from '../performance';
import type { Rng } from '../rng';
import type { PracticeEntry, PracticeResult, Track, Weather } from '../types';
import { entrantCarScore, entrantDriverScore, type Entrant, type WeekendForm } from './entrant';

/** Practice laps carry fuel and test parts, so they are slower than qualifying. */
const PRACTICE_PACE_FACTOR = 0.995;
/** How much each team's run plan hides its true pace, seconds. */
const PROGRAMME_SD = 0.35;

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * A free practice hour. It shows who is quick this weekend but decides
 * nothing: grids come from qualifying only.
 */
export function runPractice(
  number: number,
  entrants: Entrant[],
  track: Track,
  weather: Weather,
  form: WeekendForm,
  rng: Rng,
): PracticeResult {
  const wetFactor = weather === 'wet' ? 2 : 1;
  const runs = entrants.map((entrant) => {
    const car = entrantCarScore(entrant, track, form);
    const driver = entrantDriverScore(entrant, 'qualifying', weather, form);
    const ideal = idealLapTime(track, car, driver, weather) * PRACTICE_PACE_FACTOR;
    const programme = Math.abs(rng.normal(0, PROGRAMME_SD * wetFactor));
    const laps = weather === 'wet' ? rng.int(6, 18) : rng.int(18, 32);
    return { entrant, bestLap: round3(ideal + programme), laps };
  });
  runs.sort((a, b) => a.bestLap - b.bestLap);
  const entries: PracticeEntry[] = runs.map((r, i) => ({
    driverId: r.entrant.driver.id,
    teamId: r.entrant.team.id,
    position: i + 1,
    bestLap: r.bestLap,
    laps: r.laps,
  }));
  return { number, weather, entries };
}
