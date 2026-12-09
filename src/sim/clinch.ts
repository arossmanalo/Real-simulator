import { rulesForYear, type SeasonRules } from './rules';
import type { CalendarRound, GameState, RaceEntry } from './types';

export type Championship = 'drivers' | 'constructors';

export interface Clinch {
  /** Driver or team id of the champion. */
  id: string;
  /** Round after which nobody could catch them. */
  round: number;
  /** True when the sprint settled it, before that round's Grand Prix. */
  afterSprint: boolean;
  /** Grands Prix still to run at that moment. */
  racesLeft: number;
}

/** The most points one driver (or one team's two cars) can still take from a round. */
export function maxPointsFromRound(
  round: CalendarRound,
  rules: SeasonRules,
  isFinalRound: boolean,
  championship: Championship,
  sprintDone: boolean,
): number {
  const cars = championship === 'drivers' ? 1 : 2;
  const top = (table: number[]) => table.slice(0, cars).reduce((s, p) => s + p, 0);
  const multiplier = rules.doublePointsFinal && isFinalRound ? 2 : 1;
  const fastestLap = rules.fastestLapPoint ? 1 : 0;
  const race = (top(rules.racePoints) + fastestLap) * multiplier;
  const hasSprint = round.sprint && rules.sprintFormat !== 'none';
  const sprint = hasSprint && !sprintDone ? top(rules.sprintPoints) : 0;
  return race + sprint;
}

function addPoints(totals: Map<string, number>, entries: RaceEntry[], keyOf: (e: RaceEntry) => string) {
  for (const e of entries) totals.set(keyOf(e), (totals.get(keyOf(e)) ?? 0) + e.points);
}

/** True when the leader is ahead by more than anyone else could still score. */
function decided(totals: Map<string, number>, maxLeft: number): string | null {
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const [leader, second] = sorted;
  if (!leader || leader[1] <= 0) return null;
  return leader[1] > (second?.[1] ?? 0) + maxLeft ? leader[0] : null;
}

/**
 * When each title was settled this season, or null while it is still open.
 * Checks after every sprint and Grand Prix, including the sprint of a
 * weekend still in progress.
 */
export function seasonClinch(state: GameState, championship: Championship): Clinch | null {
  const rules = rulesForYear(state.year);
  const keyOf = championship === 'drivers' ? (e: RaceEntry) => e.driverId : (e: RaceEntry) => e.teamId;
  const lastIndex = state.calendar.length - 1;
  const roundMax = state.calendar.map((r, i) => maxPointsFromRound(r, rules, i === lastIndex, championship, false));
  const totals = new Map<string, number>();

  const leftAfter = (index: number, sprintDone: boolean): number => {
    const round = state.calendar[index];
    const rest = roundMax.slice(index + 1).reduce((s, p) => s + p, 0);
    if (!sprintDone || !round) return rest;
    return rest + maxPointsFromRound(round, rules, index === lastIndex, championship, true);
  };
  const check = (index: number, afterSprint: boolean): Clinch | null => {
    const id = decided(totals, leftAfter(index, afterSprint));
    const round = state.calendar[index];
    if (!id || !round) return null;
    const racesLeft = state.calendar.length - index - (afterSprint ? 0 : 1);
    return { id, round: round.round, afterSprint, racesLeft };
  };

  for (const [index, weekend] of state.results.entries()) {
    if (weekend.sprint) {
      addPoints(totals, weekend.sprint.entries, keyOf);
      const clinch = check(index, true);
      if (clinch) return clinch;
    }
    addPoints(totals, weekend.race.entries, keyOf);
    const clinch = check(index, false);
    if (clinch) return clinch;
  }

  const live = state.weekend;
  if (live?.sprint && live.done.includes('sprint')) {
    addPoints(totals, live.sprint.entries, keyOf);
    return check(state.nextRound, true);
  }
  return null;
}
