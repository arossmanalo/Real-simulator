/** Sporting rules that change by year. Simulated years after 2026 keep 2026 rules. */

export type SprintFormat =
  /** No sprints. */
  | 'none'
  /** 2021–22: Friday qualifying sets the sprint grid, the sprint sets the race grid. */
  | 'sprintSetsGrid'
  /** 2023 onward: sprint shootout for the sprint, separate qualifying for the race. */
  | 'shootout';

export interface SeasonRules {
  year: number;
  racePoints: number[];
  sprintPoints: number[];
  sprintFormat: SprintFormat;
  fastestLapPoint: boolean;
  doublePointsFinal: boolean;
  costCap: boolean;
}

const RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export function rulesForYear(year: number): SeasonRules {
  let sprintFormat: SprintFormat = 'none';
  if (year >= 2023) sprintFormat = 'shootout';
  else if (year >= 2021) sprintFormat = 'sprintSetsGrid';

  let sprintPoints: number[] = [];
  if (year === 2021) sprintPoints = [3, 2, 1];
  else if (year >= 2022) sprintPoints = [8, 7, 6, 5, 4, 3, 2, 1];

  return {
    year,
    racePoints: RACE_POINTS,
    sprintPoints,
    sprintFormat,
    fastestLapPoint: year >= 2019 && year <= 2024,
    doublePointsFinal: year === 2014,
    costCap: year >= 2021,
  };
}

const REAL_RESETS = [2014, 2017, 2022, 2026];
/** After the last real regulation change, a new set of rules arrives every five years. */
const SIMULATED_RESET_INTERVAL = 5;

export function isRegulationReset(year: number): boolean {
  if (REAL_RESETS.includes(year)) return true;
  const lastReal = REAL_RESETS[REAL_RESETS.length - 1] ?? 2026;
  return year > lastReal && (year - lastReal) % SIMULATED_RESET_INTERVAL === 0;
}

/** Cars knocked out in each of Q1 and Q2; ten cars always reach Q3. */
export function qualifyingCutSize(gridSize: number): number {
  return Math.max(0, Math.floor((gridSize - 10) / 2));
}
