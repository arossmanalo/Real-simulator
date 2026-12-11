import { idealLapTime } from '../performance';
import { qualifyingCutSize } from '../rules';
import type { Rng } from '../rng';
import type { QualifyingEntry, QualifyingResult, Track, Weather } from '../types';
import { entrantCarScore, entrantDriverScore, type Entrant, type WeekendForm } from './entrant';
import { QUALIFYING_APPROACHES } from './weekendPlan';

/** Rubber goes down and the track gets quicker in each later segment. */
const TRACK_EVOLUTION_PER_SEGMENT = 0.25;
/** Qualifying laps are on low fuel and fresh softs, so quicker than race laps. */
const QUALI_PACE_FACTOR = 0.985;

function qualifyingLap(
  entrant: Entrant,
  track: Track,
  weather: Weather,
  form: WeekendForm,
  segment: number,
  rng: Rng,
): number {
  const car = entrantCarScore(entrant, track, form);
  const driver = entrantDriverScore(entrant, 'qualifying', weather, form);
  const { consistency } = entrant.driver.stats;
  const { aggression } = entrant.driver.hidden;
  const approach = QUALIFYING_APPROACHES[entrant.plan?.qualifying ?? 'normal'];
  const ideal = idealLapTime(track, car, driver, weather) * QUALI_PACE_FACTOR + approach.pace;
  const wetFactor = weather === 'wet' ? 2 : 1;

  let best = Infinity;
  for (let run = 0; run < 2; run++) {
    const noise = Math.abs(rng.normal(0, (0.06 + (100 - consistency) * 0.005) * wetFactor)) * approach.spread;
    const mistakeChance = (0.02 + (100 - consistency) * 0.0015 + aggression * 0.0002) * wetFactor * approach.mistakes;
    const mistake = rng.chance(mistakeChance) ? rng.range(0.6, 3) : 0;
    best = approach.lastRunOnly ? ideal + noise + mistake : Math.min(best, ideal + noise + mistake);
  }
  return best - segment * TRACK_EVOLUTION_PER_SEGMENT;
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Knockout qualifying: Q1 and Q2 each drop the slowest cars until ten
 * remain for Q3. Returns entries in grid order.
 */
export function runQualifying(
  kind: QualifyingResult['kind'],
  entrants: Entrant[],
  track: Track,
  weather: Weather,
  form: WeekendForm,
  rng: Rng,
): QualifyingResult {
  const cut = qualifyingCutSize(entrants.length);
  const times = new Map<string, [number | null, number | null, number | null]>();
  for (const e of entrants) times.set(e.driver.id, [null, null, null]);

  let remaining = [...entrants];
  const eliminated: Entrant[][] = [];
  for (let segment = 0; segment < 3; segment++) {
    const laps = remaining.map((e) => {
      const lap = qualifyingLap(e, track, weather, form, segment, rng);
      const row = times.get(e.driver.id);
      if (row) row[segment] = round3(lap);
      return { entrant: e, lap };
    });
    laps.sort((a, b) => a.lap - b.lap);
    const isLast = segment === 2 || cut === 0;
    const keep = isLast ? laps.length : laps.length - cut;
    eliminated.unshift(laps.slice(keep).map((l) => l.entrant));
    remaining = laps.slice(0, keep).map((l) => l.entrant);
    if (isLast) {
      eliminated.unshift(remaining);
      break;
    }
  }

  const order = eliminated.flat();
  const entries: QualifyingEntry[] = order.map((e, i) => {
    const [q1, q2, q3] = times.get(e.driver.id) ?? [null, null, null];
    return { driverId: e.driver.id, teamId: e.team.id, position: i + 1, q1, q2, q3 };
  });
  return { kind, weather, entries };
}
