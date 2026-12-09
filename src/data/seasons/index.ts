import { season2014 } from './2014';
import { season2026 } from './2026';
import type { SeasonData } from './types';

export const SEASONS: Record<number, SeasonData> = {
  2014: season2014,
  2026: season2026,
};

export const FIRST_YEAR = 2014;
export const LAST_REAL_YEAR = 2026;

/** Years a new game can start from. */
export function startableYears(): number[] {
  return Object.keys(SEASONS).map(Number).sort((a, b) => a - b);
}

/**
 * Real data that governs a given year's calendar and team identities.
 * Years after the last real season repeat the last real season.
 * A year without its own file uses the nearest earlier file.
 */
export function seasonDataFor(year: number): SeasonData {
  const years = startableYears();
  const exact = SEASONS[year];
  if (exact) return exact;
  const earlier = years.filter((y) => y <= year);
  const chosen = earlier[earlier.length - 1] ?? years[0];
  const data = chosen === undefined ? undefined : SEASONS[chosen];
  if (!data) throw new Error('No season data is registered');
  return data;
}

/** Number of sprint weekends that were actually held each year. */
export const REAL_SPRINT_COUNTS: Record<number, number> = {
  2021: 3,
  2022: 3,
  2023: 6,
  2024: 6,
  2025: 6,
  2026: 6,
};
