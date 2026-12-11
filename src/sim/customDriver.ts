import { isCountryCode } from '../data/countries';
import { rollSeasonForm } from './aging';
import { placeDriver } from './godMode';
import { signContract } from './market';
import { makeCode } from './names';
import { preferredNumber } from './numbers';
import { addNews, driverName, teamName } from './news';
import { clampRating } from './ratings';
import type { Rng } from './rng';
import { DRIVER_STAT_KEYS, type Driver, type DriverHidden, type DriverStats, type GameState } from './types';

/** Ids of drivers the player created start with this, so they can be told apart from generated ones. */
export const CUSTOM_ID_PREFIX = 'custom-';

export function isCustomDriver(driver: Pick<Driver, 'id'>): boolean {
  return driver.id.startsWith(CUSTOM_ID_PREFIX);
}

export const MIN_CUSTOM_AGE = 15;
export const MAX_CUSTOM_AGE = 45;

export interface CustomDriverSpec {
  firstName: string;
  lastName: string;
  /** Three-letter country code, as the rest of the grid uses. */
  nationality: string;
  /** Age at the start of the current season. */
  age: number;
  stats: DriverStats;
  hidden: Omit<DriverHidden, 'seasonForm'>;
}

/** Where a new driver starts. Race and reserve seats run to the end of the current season plus `extraYears`. */
export type Placement =
  | { kind: 'junior' }
  | { kind: 'free' }
  | { kind: 'reserve'; teamId: string; extraYears: number }
  | { kind: 'race'; teamId: string; replacedDriverId: string; extraYears: number };

/** Reasons the spec cannot be used, in plain words; empty when it is fine. */
export function customDriverProblems(spec: CustomDriverSpec): string[] {
  const problems: string[] = [];
  if (!spec.firstName.trim()) problems.push('Enter a first name.');
  if (!spec.lastName.trim()) problems.push('Enter a last name.');
  const nationality = spec.nationality.trim().toUpperCase();
  if (!nationality) problems.push('Choose a nationality.');
  else if (!isCountryCode(nationality)) problems.push('Choose a nationality from the list of countries.');
  if (!Number.isInteger(spec.age) || spec.age < MIN_CUSTOM_AGE || spec.age > MAX_CUSTOM_AGE) {
    problems.push(`Age must be a whole number from ${MIN_CUSTOM_AGE} to ${MAX_CUSTOM_AGE}.`);
  }
  if (spec.hidden.peakAge < 20 || spec.hidden.peakAge > 40) problems.push('Peak age must be between 20 and 40.');
  return problems;
}

function slug(text: string): string {
  return text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

function uniqueId(state: GameState, spec: CustomDriverSpec): string {
  const base = `${CUSTOM_ID_PREFIX}${slug(spec.firstName)}-${slug(spec.lastName)}`;
  let id = base;
  for (let n = 2; state.drivers[id]; n++) id = `${base}-${n}`;
  return id;
}

/** Born on 1 July, so the driver is `age` at the season start on 1 March. */
function birthDateFor(year: number, age: number): string {
  return `${year - age - 1}-07-01`;
}

/**
 * Adds a driver the player designed and puts them where the player chose.
 * A race placement keeps the grid valid: the driver they replace becomes a
 * free agent, exactly as with any god-mode seat change.
 */
export function addCustomDriver(state: GameState, spec: CustomDriverSpec, placement: Placement, rng: Rng): Driver {
  const problems = customDriverProblems(spec);
  if (problems.length > 0) throw new Error(problems.join(' '));
  const usedCodes = new Set(Object.values(state.drivers).map((d) => d.code));
  const stats = { ...spec.stats };
  for (const key of DRIVER_STAT_KEYS) stats[key] = clampRating(stats[key]);
  const id = uniqueId(state, spec);

  const driver: Driver = {
    id,
    firstName: spec.firstName.trim(),
    lastName: spec.lastName.trim(),
    code: makeCode(spec.lastName, usedCodes),
    number: preferredNumber(id, state.year),
    nationality: spec.nationality.trim().toUpperCase(),
    birthDate: birthDateFor(state.year, spec.age),
    isReal: false,
    status: 'free',
    stats,
    hidden: {
      potential: clampRating(spec.hidden.potential),
      peakAge: Math.round(spec.hidden.peakAge),
      declineRate: Math.max(0, Math.round(spec.hidden.declineRate * 10) / 10),
      aggression: clampRating(spec.hidden.aggression),
      seasonForm: rollSeasonForm(rng),
    },
    morale: 70,
    seasonsWithoutSeat: 0,
    career: [],
  };
  state.drivers[driver.id] = driver;

  const name = driverName(state, driver.id);
  switch (placement.kind) {
    case 'junior':
      driver.status = 'junior';
      addNews(state, 'rookie', `${name} joins the junior ranks.`, [driver.id]);
      break;
    case 'free':
      addNews(state, 'rookie', `${name} is available as a free agent.`, [driver.id]);
      break;
    case 'reserve': {
      if (!state.teams[placement.teamId]?.active) throw new Error(`${placement.teamId} is not on the grid`);
      const endYear = state.year + Math.max(0, placement.extraYears);
      signContract(state, driver, placement.teamId, 'reserve', state.year, endYear);
      driver.status = 'reserve';
      addNews(state, 'contract', `${teamName(state, placement.teamId)} sign ${name} as reserve driver.`, [driver.id], [placement.teamId]);
      break;
    }
    case 'race':
      placeDriver(state, driver.id, placement.teamId, placement.replacedDriverId, placement.extraYears);
      addNews(
        state,
        'transfer',
        `${name} takes a race seat at ${teamName(state, placement.teamId)}, replacing ${driverName(state, placement.replacedDriverId)}.`,
        [driver.id, placement.replacedDriverId],
        [placement.teamId],
      );
      break;
  }
  return driver;
}
