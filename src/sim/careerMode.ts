import { GROWTH_PER_YEAR, SKILL_KEYS } from './aging';
import { addCustomDriver, type CustomDriverSpec } from './customDriver';
import { activeContracts } from './entrants';
import { expectedPositions } from './manager';
import { endContract, signContract } from './market';
import { salaryFor } from './newGame';
import { addNews, driverName, teamName } from './news';
import { careerDriverId } from './player';
import { ageInSeason, clampRating, overall } from './ratings';
import type { Rng } from './rng';
import type { CareerOffer, CareerState, Contract, Driver, DriverStats, GameState, Team, TrainableStat } from './types';
import { driverValue, reviewSeason, teamDesirability } from './valuation';

export type TalentLevel = 'prodigy' | 'strong' | 'solid';

/** The ceiling a new career driver can grow to, by talent level. */
export const TALENT_POTENTIAL: Record<TalentLevel, number> = { prodigy: 95, strong: 89, solid: 83 };

export const CAREER_MIN_AGE = 17;
export const CAREER_MAX_AGE = 22;
const CAREER_PEAK_AGE = 28;

export interface CareerSetup {
  firstName: string;
  lastName: string;
  nationality: string;
  age: number;
  talent: TalentLevel;
  /** Team whose race seat the driver starts in; null starts them as a junior. */
  startTeamId: string | null;
}

/** Ratings of a new driver: short of their ceiling by what the years before their peak will add. */
export function rookieSpec(setup: CareerSetup): CustomDriverSpec {
  const potential = TALENT_POTENTIAL[setup.talent];
  const yearsToPeak = Math.max(0, CAREER_PEAK_AGE - setup.age);
  const stats: DriverStats = {
    pace: 0, qualifying: 0, racecraft: 0, defending: 0, consistency: 0, tyreManagement: 0, wet: 0, starts: 0,
    experience: clampRating(20 + (setup.age - CAREER_MIN_AGE) * 4),
  };
  for (const key of SKILL_KEYS) stats[key] = clampRating(potential - yearsToPeak * GROWTH_PER_YEAR[key] - 2);
  return {
    firstName: setup.firstName,
    lastName: setup.lastName,
    nationality: setup.nationality,
    age: setup.age,
    stats,
    hidden: { potential, peakAge: CAREER_PEAK_AGE, declineRate: 1.2, aggression: 55 },
  };
}

/** Teams willing to give a newcomer a race seat: the four expected to be slowest. */
export function careerStartingTeams(state: GameState): Team[] {
  const expected = expectedPositions(state);
  return Object.values(state.teams)
    .filter((t) => t.active)
    .sort((a, b) => (expected.get(b.id) ?? 0) - (expected.get(a.id) ?? 0))
    .slice(0, 4);
}

/** Creates the player's driver and switches the save to career mode. */
export function startCareer(state: GameState, setup: CareerSetup, rng: Rng): Driver {
  const spec = rookieSpec(setup);
  let driver: Driver;
  if (setup.startTeamId) {
    if (!careerStartingTeams(state).some((t) => t.id === setup.startTeamId)) {
      throw new Error('That team will not give a newcomer a race seat');
    }
    const seats = activeContracts(state, 'race').filter((c) => c.teamId === setup.startTeamId);
    const replaced = seats
      .map((c) => state.drivers[c.driverId])
      .filter((d): d is Driver => d !== undefined)
      .sort((a, b) => overall(a) - overall(b))[0];
    if (!replaced) throw new Error('That team has no race seat to offer');
    driver = addCustomDriver(state, spec, { kind: 'race', teamId: setup.startTeamId, replacedDriverId: replaced.id, extraYears: 1 }, rng);
  } else {
    driver = addCustomDriver(state, spec, { kind: 'junior' }, rng);
  }
  state.mode = 'career';
  state.career = { driverId: driver.id, trainingFocus: null, offers: [] };
  return driver;
}

function requireCareer(state: GameState): CareerState {
  if (state.mode !== 'career' || !state.career) throw new Error('This save is not in career mode');
  return state.career;
}

export function setTrainingFocus(state: GameState, focus: TrainableStat | null): void {
  requireCareer(state).trainingFocus = focus;
}

/** Extra rating points a winter of focused training adds to the chosen skill. */
export const TRAINING_GAIN = 2;
/** All-round training adds a point to this many of the weakest skills. */
export const ALL_ROUND_SKILLS = 2;
/** Training cannot lift a skill further than this above the driver's potential. */
export const TRAINING_HEADROOM = 4;

function train(driver: Driver, key: TrainableStat, gain: number): void {
  const limit = Math.min(99, driver.hidden.potential + TRAINING_HEADROOM);
  const current = driver.stats[key];
  if (current >= limit) return;
  driver.stats[key] = clampRating(Math.min(limit, current + gain));
}

/** Winter training for the career driver, on top of normal development. */
export function applyTraining(state: GameState): void {
  const id = careerDriverId(state);
  const driver = id ? state.drivers[id] : undefined;
  if (!driver || driver.status === 'retired' || !state.career) return;
  const focus = state.career.trainingFocus;
  if (focus) {
    train(driver, focus, TRAINING_GAIN);
    return;
  }
  const weakest = [...SKILL_KEYS].sort((a, b) => driver.stats[a] - driver.stats[b]).slice(0, ALL_ROUND_SKILLS);
  for (const key of weakest) train(driver, key, 1);
}

function contractsCovering(state: GameState, year: number, role: Contract['role']): Contract[] {
  return state.contracts.filter((c) => c.startYear <= year && c.endYear >= year && c.role === role);
}

/**
 * Teams with a race seat open for next season look at everyone available
 * and offer the player's driver a seat if they rank among the team's top
 * picks. A better team may also try to buy the driver out of a running
 * contract. Teams that are not interested do not call.
 */
export function generateCareerOffers(state: GameState, rng: Rng): void {
  const career = state.career;
  const id = careerDriverId(state);
  const driver = id ? state.drivers[id] : undefined;
  if (!career || !driver || driver.status === 'retired') return;
  const nextYear = state.year + 1;
  const reviews = reviewSeason(state.results, state.drivers);
  const raceNext = contractsCovering(state, nextYear, 'race');
  const ownNext = raceNext.find((c) => c.driverId === driver.id) ?? null;
  const seatedNext = new Set(raceNext.map((c) => c.driverId));
  const pool = Object.values(state.drivers).filter(
    (d) => d.status !== 'retired' && ageInSeason(d, nextYear) >= 18 && (!seatedNext.has(d.id) || d.id === driver.id),
  );
  const raceTeam = (d: Driver) => reviews.get(d.id)?.teamId ?? null;
  const valueTo = (team: Team, d: Driver) => driverValue(d, nextYear, reviews.get(d.id)) + (raceTeam(d) === team.id ? 3 : 0);
  const ownTeam = ownNext ? state.teams[ownNext.teamId] : undefined;
  const ownDesirability = ownTeam ? teamDesirability(ownTeam, state) : 0;

  const offers: CareerOffer[] = [];
  for (const team of Object.values(state.teams)) {
    if (!team.active) continue;
    const open = 2 - raceNext.filter((c) => c.teamId === team.id).length;
    if (open <= 0) continue;
    if (ownNext && teamDesirability(team, state) < ownDesirability + 15) continue;
    const ranked = [...pool].sort((a, b) => valueTo(team, b) - valueTo(team, a));
    const rank = ranked.findIndex((d) => d.id === driver.id);
    if (rank < 0 || rank >= open + 1) continue;
    const value = valueTo(team, driver);
    const years = ageInSeason(driver, nextYear) >= 34 ? 1 : value >= 88 ? rng.int(2, 3) : rng.int(1, 2);
    const salaryK = Math.round(salaryFor(driver) * (0.9 + teamDesirability(team, state) / 250));
    offers.push({ teamId: team.id, role: 'race', years, salaryK });
  }

  if (!ownNext && offers.length < 2) {
    const reserveTeam = Object.values(state.teams)
      .filter((t) => t.active && !contractsCovering(state, nextYear, 'reserve').some((c) => c.teamId === t.id))
      .sort((a, b) => teamDesirability(b, state) - teamDesirability(a, state))[0];
    if (reserveTeam && !offers.some((o) => o.teamId === reserveTeam.id)) {
      offers.push({ teamId: reserveTeam.id, role: 'reserve', years: 1, salaryK: 300 });
    }
  }
  career.offers = offers;
  if (offers.length > 0) {
    addNews(state, 'contract', `${driverName(state, driver.id)} has ${offers.length} offer${offers.length === 1 ? '' : 's'} for ${nextYear}.`, [driver.id]);
  }
}

/** Signs the chosen offer for next season, ending any other deal that covers it. */
export function acceptCareerOffer(state: GameState, index: number): void {
  const career = requireCareer(state);
  const offer = career.offers[index];
  const driver = state.drivers[career.driverId];
  if (!offer || !driver) throw new Error('That offer is no longer on the table');
  const nextYear = state.year + 1;
  for (const c of state.contracts) {
    if (c.driverId === driver.id && c.endYear >= nextYear) endContract(c, nextYear);
  }
  const contract = signContract(state, driver, offer.teamId, offer.role, nextYear, nextYear + offer.years - 1);
  contract.salaryK = offer.salaryK;
  career.offers = [];
  const role = offer.role === 'race' ? 'race driver' : 'reserve driver';
  addNews(state, 'transfer', `${driverName(state, driver.id)} signs for ${teamName(state, offer.teamId)} as ${role} from ${nextYear} (${offer.years}-year deal).`, [driver.id], [offer.teamId]);
}

export function declineCareerOffers(state: GameState): void {
  requireCareer(state).offers = [];
}
