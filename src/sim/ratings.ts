import type { Driver, DriverStatKey, DriverStats } from './types';

/** Weights for the overall rating. They sum to 100. */
export const OVERALL_WEIGHTS: Record<DriverStatKey, number> = {
  pace: 25,
  racecraft: 14,
  consistency: 14,
  qualifying: 12,
  tyreManagement: 10,
  defending: 8,
  wet: 7,
  experience: 6,
  starts: 4,
};

export function overallFromStats(stats: DriverStats): number {
  let total = 0;
  for (const key of Object.keys(OVERALL_WEIGHTS) as DriverStatKey[]) {
    total += stats[key] * OVERALL_WEIGHTS[key];
  }
  return Math.round(total / 100);
}

export function overall(driver: Driver): number {
  return overallFromStats(driver.stats);
}

export function clampRating(value: number): number {
  return Math.max(1, Math.min(99, Math.round(value)));
}

/** Age in whole years on the given ISO date. */
export function ageOn(birthDate: string, isoDate: string): number {
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [y, m, d] = isoDate.split('-').map(Number);
  if (by === undefined || bm === undefined || bd === undefined) {
    throw new Error(`Invalid birth date "${birthDate}", expected YYYY-MM-DD`);
  }
  if (y === undefined || m === undefined || d === undefined) {
    throw new Error(`Invalid date "${isoDate}", expected YYYY-MM-DD`);
  }
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age--;
  return age;
}

/** Ages in the sim are measured at the start of the season. */
export function seasonStartDate(year: number): string {
  return `${year}-03-01`;
}

export function ageInSeason(driver: Pick<Driver, 'birthDate'>, year: number): number {
  return ageOn(driver.birthDate, seasonStartDate(year));
}
