import type { SeasonRules } from '../rules';
import type { Rng } from '../rng';
import type { CalendarRound, RaceRecord, Track, Weather, WeekendResult } from '../types';
import { rollWeekendForm, type Entrant } from './entrant';
import { runQualifying } from './qualifying';
import { simulateRace } from './race';

export interface WeekendInput {
  round: CalendarRound;
  track: Track;
  entrants: Entrant[];
  rules: SeasonRules;
  isFinalRound: boolean;
  /** Forces the weather for every session (god mode). */
  weatherOverride: Weather | null;
  rng: Rng;
}

/** A finisher must complete this share of the distance to be classified. */
const CLASSIFIED_SHARE = 0.9;

function sessionWeather(track: Track, override: Weather | null, rng: Rng): Weather {
  if (override) return override;
  return rng.chance(track.rainChance) ? 'wet' : 'dry';
}

/** Weather for each lap: dry, wet throughout (maybe drying), or a passing shower. */
export function raceWeatherPlan(laps: number, track: Track, override: Weather | null, rng: Rng): Weather[] {
  const plan: Weather[] = Array.from({ length: laps }, () => override ?? 'dry');
  if (override) return plan;
  const roll = rng.next();
  if (roll < track.rainChance * 0.45) {
    const dryFrom = rng.chance(0.5) ? Math.floor(laps * rng.range(0.4, 0.8)) : laps;
    for (let i = 0; i < laps; i++) plan[i] = i < dryFrom ? 'wet' : 'dry';
  } else if (roll < track.rainChance) {
    const start = Math.floor(laps * rng.range(0.2, 0.7));
    const length = rng.int(5, 15);
    for (let i = start; i < Math.min(laps, start + length); i++) plan[i] = 'wet';
  }
  return plan;
}

export function awardPoints(
  record: RaceRecord,
  table: number[],
  fastestLapPoint: boolean,
  multiplier: number,
): void {
  for (const entry of record.entries) {
    const classified = entry.lapsCompleted >= Math.ceil(record.laps * CLASSIFIED_SHARE);
    const base = classified ? (table[entry.position - 1] ?? 0) : 0;
    const bonus = fastestLapPoint && entry.fastestLap && classified && entry.position <= 10 ? 1 : 0;
    entry.points = (base + bonus) * multiplier;
  }
}

export function sprintLaps(raceLaps: number): number {
  return Math.round(raceLaps / 3);
}

export function runWeekend(input: WeekendInput): WeekendResult {
  const { round, track, entrants, rules, rng, weatherOverride } = input;
  const form = rollWeekendForm(entrants, rng);
  const byId = new Map(entrants.map((e) => [e.driver.id, e]));
  const gridFrom = (ids: string[]) =>
    ids.map((id) => {
      const entrant = byId.get(id);
      if (!entrant) throw new Error(`Driver ${id} is not entered this weekend`);
      return entrant;
    });

  const hasSprint = round.sprint && rules.sprintFormat !== 'none';
  const raceMultiplier = rules.doublePointsFinal && input.isFinalRound ? 2 : 1;

  let sprintQualifying: WeekendResult['sprintQualifying'] = null;
  let sprint: RaceRecord | null = null;
  let raceGridIds: string[];

  const qualifying = runQualifying(
    'qualifying',
    entrants,
    track,
    sessionWeather(track, weatherOverride, rng),
    form,
    rng,
  );
  const qualiOrder = qualifying.entries.map((e) => e.driverId);
  raceGridIds = qualiOrder;

  if (hasSprint) {
    let sprintGridIds = qualiOrder;
    if (rules.sprintFormat === 'shootout') {
      sprintQualifying = runQualifying(
        'sprintQualifying',
        entrants,
        track,
        sessionWeather(track, weatherOverride, rng),
        form,
        rng,
      );
      sprintGridIds = sprintQualifying.entries.map((e) => e.driverId);
    }
    const laps = sprintLaps(track.laps);
    sprint = simulateRace({
      kind: 'sprint',
      laps,
      grid: gridFrom(sprintGridIds),
      track,
      weatherByLap: raceWeatherPlan(laps, track, weatherOverride, rng),
      form,
      overtakeAid: true,
      rng,
    });
    awardPoints(sprint, rules.sprintPoints, false, 1);
    if (rules.sprintFormat === 'sprintSetsGrid') {
      raceGridIds = sprint.entries.map((e) => e.driverId);
    }
  }

  const race = simulateRace({
    kind: 'race',
    laps: track.laps,
    grid: gridFrom(raceGridIds),
    track,
    weatherByLap: raceWeatherPlan(track.laps, track, weatherOverride, rng),
    form,
    overtakeAid: true,
    rng,
  });
  awardPoints(race, rules.racePoints, rules.fastestLapPoint, raceMultiplier);

  return { round: round.round, trackId: track.id, sprintQualifying, sprint, qualifying, race };
}
