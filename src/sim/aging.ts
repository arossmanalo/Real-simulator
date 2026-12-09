import { addNews, driverName } from './news';
import { ageInSeason, clampRating, overallFromStats } from './ratings';
import type { Rng } from './rng';
import type { Driver, DriverStatKey, DriverStats, GameState } from './types';

export type SkillKey = Exclude<DriverStatKey, 'experience'>;

/** Skill stats in the order real-driver peak tuples use. */
export const SKILL_KEYS: SkillKey[] = [
  'pace',
  'qualifying',
  'racecraft',
  'defending',
  'consistency',
  'tyreManagement',
  'wet',
  'starts',
];

/** Rating points a driver is short of their peak per year of youth, per stat. */
export const GROWTH_PER_YEAR: Record<SkillKey, number> = {
  pace: 0.6,
  qualifying: 0.7,
  racecraft: 1.2,
  defending: 1.2,
  consistency: 1.8,
  tyreManagement: 1.6,
  wet: 0.9,
  starts: 0.6,
};

/** How strongly each stat fades after the peak plateau (1 = the full decline rate). */
export const DECLINE_SHARE: Record<SkillKey, number> = {
  pace: 1,
  qualifying: 1,
  racecraft: 0.5,
  defending: 0.4,
  consistency: 0.4,
  tyreManagement: 0.3,
  wet: 0.6,
  starts: 0.5,
};

export const PLATEAU_YEARS = 3;

export const SEASON_FORM_SD = 1.5;

export function rollSeasonForm(rng: Rng): number {
  return Math.round(rng.normal(0, SEASON_FORM_SD) * 10) / 10;
}

function potentialGap(driver: Driver): number {
  const peakExperience: DriverStats = { ...driver.stats, experience: 95 };
  return driver.hidden.potential - overallFromStats(peakExperience);
}

/**
 * One winter of development for a driver: young drivers grow toward their
 * potential (faster after a strong season), drivers past their plateau lose
 * speed, everyone gains experience from the races they started.
 */
export function ageDriver(driver: Driver, nextYear: number, startsLastSeason: number, strongSeason: boolean, rng: Rng): void {
  const age = ageInSeason(driver, nextYear);
  const { peakAge, declineRate } = driver.hidden;

  if (age <= peakAge) {
    const gap = potentialGap(driver);
    if (gap > 0) {
      const pace = Math.min(1, gap / 8) * (strongSeason ? 1.3 : 1);
      for (const key of SKILL_KEYS) {
        const step = GROWTH_PER_YEAR[key] * pace * rng.range(0.5, 1.5);
        driver.stats[key] = clampRating(driver.stats[key] + step);
      }
    }
  } else if (age > peakAge + PLATEAU_YEARS) {
    for (const key of SKILL_KEYS) {
      const loss = declineRate * DECLINE_SHARE[key] * rng.range(0.5, 1.5);
      driver.stats[key] = clampRating(driver.stats[key] - loss);
    }
  } else {
    for (const key of SKILL_KEYS) {
      driver.stats[key] = clampRating(driver.stats[key] + rng.normal(0, 0.6));
    }
  }

  const experienceGain = startsLastSeason > 0 ? 2 + startsLastSeason * 0.3 : driver.status === 'reserve' ? 2 : 1.5;
  driver.stats.experience = clampRating(driver.stats.experience + experienceGain);
}

/** Ages every driver still in the sport. Called once per winter. */
export function ageAllDrivers(state: GameState, nextYear: number, rng: Rng): void {
  const starts = new Map<string, number>();
  const points = new Map<string, number>();
  for (const weekend of state.results) {
    for (const e of weekend.race.entries) {
      starts.set(e.driverId, (starts.get(e.driverId) ?? 0) + 1);
      points.set(e.driverId, (points.get(e.driverId) ?? 0) + e.points);
    }
  }
  const teammatePoints = new Map<string, number>();
  for (const weekend of state.results) {
    for (const e of weekend.race.entries) {
      const mate = weekend.race.entries.find((o) => o.teamId === e.teamId && o.driverId !== e.driverId);
      if (mate) teammatePoints.set(e.driverId, (teammatePoints.get(e.driverId) ?? 0) + mate.points);
    }
  }

  for (const driver of Object.values(state.drivers)) {
    if (driver.status === 'retired') continue;
    const before = overallFromStats(driver.stats);
    const own = points.get(driver.id) ?? 0;
    const mate = teammatePoints.get(driver.id) ?? 0;
    const strongSeason = own > 10 && own > mate * 1.25;
    ageDriver(driver, nextYear, starts.get(driver.id) ?? 0, strongSeason, rng);
    driver.hidden.seasonForm = rollSeasonForm(rng);
    const after = overallFromStats(driver.stats);
    if (driver.status === 'racing' && after - before >= 3) {
      addNews(state, 'rookie', `${driverName(state, driver.id)} has made a big step over the winter (overall ${before} → ${after}).`, [driver.id]);
    }
  }
}
