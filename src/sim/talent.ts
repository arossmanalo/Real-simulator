import { buildDriver, DRIVER_PROFILES, isInPool } from '../data/drivers';
import { GROWTH_PER_YEAR, rollSeasonForm, SKILL_KEYS } from './aging';
import { addNews, driverName } from './news';
import { careerDriverId } from './player';
import { makeCode, randomName } from './names';
import { preferredNumber } from './numbers';
import { ageInSeason, clampRating, overall } from './ratings';
import type { Rng } from './rng';
import type { Driver, DriverStats, GameState } from './types';

/** Fictional juniors who join the feeder series each year. */
const FICTIONAL_ROOKIES_PER_YEAR = 5;
/** Real juniors join the pool only while young; older ones would have joined already. */
const MAX_REAL_JUNIOR_ENTRY_AGE = 22;

/** Potential for a generated driver; true stars are rare. */
function rollPotential(rng: Rng): number {
  if (rng.chance(0.02)) return clampRating(rng.range(92, 97));
  if (rng.chance(0.1)) return clampRating(rng.range(86, 92));
  return clampRating(rng.normal(77, 4));
}

export function generateDriver(state: GameState, year: number, rng: Rng): Driver {
  const name = randomName(rng);
  const usedCodes = new Set(Object.values(state.drivers).map((d) => d.code));
  const age = rng.int(17, 20);
  const birthMonth = String(rng.int(1, 12)).padStart(2, '0');
  const birthDay = String(rng.int(1, 28)).padStart(2, '0');
  const potential = rollPotential(rng);
  const peakAge = rng.int(26, 29);
  const stats: Partial<DriverStats> = {};
  for (const key of SKILL_KEYS) {
    const peak = potential + rng.normal(0, 3);
    stats[key] = clampRating(peak - (peakAge - age) * GROWTH_PER_YEAR[key] - rng.range(0, 3));
  }
  let id = `gen-${year}-${name.lastName.toLowerCase().replace(/[^a-z]/g, '')}`;
  let n = 2;
  while (state.drivers[id]) id = `gen-${year}-${name.lastName.toLowerCase().replace(/[^a-z]/g, '')}-${n++}`;

  return {
    id,
    firstName: name.firstName,
    lastName: name.lastName,
    code: makeCode(name.lastName, usedCodes),
    number: preferredNumber(id, year),
    nationality: name.nationality,
    birthDate: `${year - age - 1}-${birthMonth}-${birthDay}`,
    isReal: false,
    status: 'junior',
    stats: {
      pace: stats.pace ?? 60,
      qualifying: stats.qualifying ?? 60,
      racecraft: stats.racecraft ?? 60,
      defending: stats.defending ?? 60,
      consistency: stats.consistency ?? 60,
      tyreManagement: stats.tyreManagement ?? 60,
      wet: stats.wet ?? 60,
      starts: stats.starts ?? 60,
      experience: clampRating(20 + (age - 17) * 4),
    },
    hidden: {
      potential,
      peakAge,
      declineRate: Math.round(rng.range(0.8, 2.2) * 10) / 10,
      aggression: clampRating(rng.normal(55, 12)),
      seasonForm: rollSeasonForm(rng),
    },
    morale: 70,
    seasonsWithoutSeat: 0,
    career: [],
  };
}

/** New juniors for a season: real drivers coming of age, plus generated ones. */
export function addNewTalent(state: GameState, year: number, rng: Rng): void {
  for (const profile of DRIVER_PROFILES) {
    if (state.drivers[profile.id]) continue;
    if (!isInPool(profile, year)) continue;
    if (ageInSeason(profile, year) > MAX_REAL_JUNIOR_ENTRY_AGE) continue;
    const driver = buildDriver(profile, year);
    driver.hidden.seasonForm = rollSeasonForm(rng);
    state.drivers[driver.id] = driver;
  }
  for (let i = 0; i < FICTIONAL_ROOKIES_PER_YEAR; i++) {
    const driver = generateDriver(state, year, rng);
    state.drivers[driver.id] = driver;
    if (driver.hidden.potential >= 92) {
      addNews(state, 'rookie', `Scouts rave about ${driverName(state, driver.id)}, a ${ageInSeason(driver, year)}-year-old in the junior ranks.`, [driver.id]);
    }
  }
}

/** Juniors who are not going to make it leave the pool, keeping it a manageable size. */
export function pruneJuniors(state: GameState, year: number): void {
  const playerDriver = careerDriverId(state);
  for (const driver of Object.values(state.drivers)) {
    if (driver.status !== 'junior' || driver.id === playerDriver) continue;
    const age = ageInSeason(driver, year);
    if ((age >= 24 && overall(driver) < 78) || age >= 27) {
      driver.status = 'retired';
    }
  }
}
