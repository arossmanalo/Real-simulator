import { GROWTH_PER_YEAR, SKILL_KEYS } from './aging';
import { careerTotals, fullCareer } from './career';
import { ownTeamOffer, setCareerTargets } from './careerObjectives';
import { reputationOf, reputationPay, reputationValue } from './careerMedia';
import { canRaceInF1, enterFeederSeries, feederReputation } from './feeder';
import { addCustomDriver, type CustomDriverSpec } from './customDriver';
import { activeContracts } from './entrants';
import { placeDriver } from './godMode';
import { expectedPositions } from './manager';
import { endContract, signContract } from './market';
import { salaryFor } from './newGame';
import { addNews, driverName, teamName } from './news';
import { careerDriverId } from './player';
import { ageInSeason, clampRating, overall } from './ratings';
import type { Rng } from './rng';
import type { CareerOffer, CareerState, Contract, Driver, DriverStats, GameState, Team, TrainableStat } from './types';
import { driverValue, reviewSeason, teamDesirability } from './valuation';
import { freeNumber, isAllowedNumber, takenNumbers } from './numbers';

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
  /** Race number the player picked; left out, they get a free one. */
  number?: number;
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
  // Taken before the player joins, so their number never displaces a driver already on the grid.
  const taken = takenNumbers(state);
  if (setup.number !== undefined && taken.has(setup.number)) {
    throw new Error(`Number ${setup.number} belongs to another driver`);
  }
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
  if (setup.number !== undefined && !isAllowedNumber(setup.number, driver.id, state.year)) {
    throw new Error(`Number ${setup.number} cannot be used: pick a whole number from 2 to 99 other than 17`);
  }
  driver.number = setup.number ?? freeNumber(driver.id, state.year, taken);
  state.mode = 'career';
  state.career = { driverId: driver.id, trainingFocus: null, offers: [] };
  setCareerTargets(state);
  enterFeederSeries(state, rng);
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

/** Share of the calendar raced before the summer break, when talks for next season open. */
const SUMMER_BREAK_SHARE = 0.58;
/** Chance per weekend that an interested team makes its offer before the season ends. */
const OFFER_CHANCE = 0.35;

/** First round after which teams talk to the career driver about next season. */
export function summerBreakRound(state: GameState): number {
  return Math.round(state.calendar.length * SUMMER_BREAK_SHARE);
}

/**
 * Teams with a race seat open for next season that want the career driver:
 * they rank the driver among their top picks from everyone available. A
 * clearly better team may also want to buy the driver out of a running
 * contract.
 */
function nextSeasonInterest(state: GameState, driver: Driver, rng: Rng): CareerOffer[] {
  if (!state.career || !canRaceInF1(state, true)) return [];
  const nextYear = state.year + 1;
  const reputation = feederReputation(state, state.career);
  const fame = reputationOf(state, state.career);
  const reviews = reviewSeason(state.results, state.drivers);
  const raceNext = contractsCovering(state, nextYear, 'race');
  const ownNext = raceNext.find((c) => c.driverId === driver.id) ?? null;
  const seatedNext = new Set(raceNext.map((c) => c.driverId));
  const pool = Object.values(state.drivers).filter(
    (d) => d.status !== 'retired' && ageInSeason(d, nextYear) >= 18 && (!seatedNext.has(d.id) || d.id === driver.id),
  );
  const raceTeam = (d: Driver) => reviews.get(d.id)?.teamId ?? null;
  const valueTo = (team: Team, d: Driver) =>
    driverValue(d, nextYear, reviews.get(d.id)) + (raceTeam(d) === team.id ? 3 : 0) + (d.id === driver.id ? reputation + reputationValue(fame) : 0);
  const ownTeam = ownNext ? state.teams[ownNext.teamId] : undefined;
  const ownDesirability = ownTeam ? teamDesirability(ownTeam, state) : 0;

  const offers: CareerOffer[] = [];
  for (const team of Object.values(state.teams)) {
    if (!team.active || team.id === ownNext?.teamId) continue;
    const open = 2 - raceNext.filter((c) => c.teamId === team.id).length;
    if (open <= 0) continue;
    // A release clause lets a team that is only somewhat better buy the driver out.
    const margin = ownNext?.releaseClause ? 5 : 15;
    if (ownNext && teamDesirability(team, state) < ownDesirability + margin) continue;
    const ranked = [...pool].sort((a, b) => valueTo(team, b) - valueTo(team, a));
    const rank = ranked.findIndex((d) => d.id === driver.id);
    if (rank < 0 || rank >= open + 1) continue;
    const value = valueTo(team, driver);
    const years = ageInSeason(driver, nextYear) >= 34 ? 1 : value >= 88 ? rng.int(2, 3) : rng.int(1, 2);
    const salaryK = Math.round(salaryFor(driver) * (0.9 + teamDesirability(team, state) / 250) * reputationPay(fame));
    offers.push({ teamId: team.id, role: 'race', years, salaryK });
  }
  return offers;
}

/**
 * From the summer break, talks for next season run after every weekend.
 * Interested teams call one by one over the second half of the season;
 * any still interested at the final race call then. A team whose interest
 * fades, because the driver's form dropped or someone better came free,
 * withdraws its offer. A driver left without a race offer at the end
 * hears from the best team with a reserve seat open. A driver who has
 * announced their retirement gets no offers for next season.
 */
export function updateNextSeasonOffers(state: GameState, rng: Rng): void {
  const career = state.career;
  const id = careerDriverId(state);
  const driver = id ? state.drivers[id] : undefined;
  if (!career || !driver || driver.status === 'retired') return;
  // Nobody offers next season's seat to a driver who has said they are retiring.
  if (career.retirement) {
    career.offers = career.offers.filter((o) => o.replaces !== undefined);
    return;
  }
  if (state.nextRound < summerBreakRound(state)) return;
  const final = state.nextRound >= state.calendar.length;
  const nextYear = state.year + 1;
  const name = driverName(state, driver.id);

  const interested = ownTeamOffer(state, career, nextSeasonInterest(state, driver, rng));
  const promotions = career.offers.filter((o) => o.replaces !== undefined);
  const standing = career.offers.filter((o) => o.replaces === undefined);
  const kept = standing.filter((o) => o.role === 'reserve' || interested.some((i) => i.teamId === o.teamId));
  for (const o of standing.filter((o) => !kept.includes(o))) {
    addNews(state, 'contract', `${teamName(state, o.teamId)} withdraw their ${nextYear} offer to ${name}.`, [driver.id], [o.teamId]);
  }
  const declined = new Set(career.declined ?? []);
  const added = interested.filter(
    (i) => !declined.has(i.teamId) && !kept.some((k) => k.teamId === i.teamId) && (final || rng.chance(OFFER_CHANCE)),
  );
  for (const o of added) {
    addNews(state, 'contract', `${teamName(state, o.teamId)} offer ${name} a race seat for ${nextYear} (${o.years}-year deal).`, [driver.id], [o.teamId]);
  }
  const offers = [...kept, ...added];

  const signedNext = contractsCovering(state, nextYear, 'race').some((c) => c.driverId === driver.id);
  const raceOffers = offers.filter((o) => o.role === 'race').length;
  if (final && !signedNext && raceOffers < 2 && !offers.some((o) => o.role === 'reserve')) {
    const reserveTeam = Object.values(state.teams)
      .filter((t) => t.active && !contractsCovering(state, nextYear, 'reserve').some((c) => c.teamId === t.id))
      .sort((a, b) => teamDesirability(b, state) - teamDesirability(a, state))[0];
    if (reserveTeam && !offers.some((o) => o.teamId === reserveTeam.id)) {
      offers.push({ teamId: reserveTeam.id, role: 'reserve', years: 1, salaryK: 300 });
      addNews(state, 'contract', `${teamName(state, reserveTeam.id)} offer ${name} a reserve role for ${nextYear}.`, [driver.id], [reserveTeam.id]);
    }
  }
  career.offers = [...promotions, ...offers];
}

/** Teams judge this season's form only after this many races. */
export const PROMOTION_FROM_ROUND = 4;
/** Chance per weekend that an interested team actually calls. */
const PROMOTION_CHANCE = 0.25;
/** How much better than the incumbent the career driver must look. */
const PROMOTION_MARGIN = 3;
/** Races a team waits before asking again after its promotion was turned down. */
export const PROMOTION_COOLDOWN_RACES = 4;
/** An incumbent is only replaced while losing the teammate battle this badly. */
const INCUMBENT_HEAD_TO_HEAD = 0.3;
/** A career driver with a race seat must be beating their teammate this often to get noticed. */
const STANDOUT_HEAD_TO_HEAD = 0.6;
/** Rating points this season's teammate battle is worth, from all lost to all won. */
const FORM_WEIGHT = 12;

/**
 * After each weekend in mid-season, a team whose race driver is struggling
 * may offer the career driver that seat straight away, if the career driver
 * is clearly the better option on this season's form. Teams only call when
 * the move is a step up: any team for a driver without a race seat, a more
 * attractive team for one who has one. An unanswered offer lapses after the
 * next race.
 */
export function considerCareerPromotion(state: GameState, rng: Rng): void {
  const career = state.career;
  const id = careerDriverId(state);
  const driver = id ? state.drivers[id] : undefined;
  if (!career || !driver || driver.status === 'retired') return;
  for (const lapsed of career.offers.filter((o) => o.replaces !== undefined)) snubPromotion(state, career, lapsed.teamId);
  career.offers = career.offers.filter((o) => o.replaces === undefined);

  const roundsLeft = state.calendar.length - state.nextRound;
  if (state.nextRound < PROMOTION_FROM_ROUND || roundsLeft < 3) return;
  if (ageInSeason(driver, state.year) < 18 || !canRaceInF1(state, false)) return;

  const reviews = reviewSeason(state.results, state.drivers);
  // A team mid-season needs results now: current ability and this season's
  // teammate battle count, future potential does not.
  const formValue = (d: Driver) => {
    const review = reviews.get(d.id);
    const form = review && review.races >= PROMOTION_FROM_ROUND ? (review.headToHead - 0.5) * FORM_WEIGHT : 0;
    return overall(d) + form;
  };
  const raceContracts = activeContracts(state, 'race');
  const ownSeat = raceContracts.find((c) => c.driverId === driver.id);
  const ownReview = reviews.get(driver.id);
  if (ownSeat && (!ownReview || ownReview.races < PROMOTION_FROM_ROUND || ownReview.headToHead < STANDOUT_HEAD_TO_HEAD)) return;
  const ownTeam = ownSeat ? state.teams[ownSeat.teamId] : undefined;
  const floor = ownTeam ? teamDesirability(ownTeam, state) + 5 : -Infinity;
  const value = formValue(driver);

  const chances: { team: Team; replaces: Driver; appeal: number }[] = [];
  for (const team of Object.values(state.teams)) {
    if (!team.active || team.id === ownSeat?.teamId) continue;
    if ((career.promotionCooldowns?.[team.id] ?? 0) > state.nextRound) continue;
    const appeal = teamDesirability(team, state);
    if (appeal <= floor) continue;
    for (const contract of raceContracts.filter((c) => c.teamId === team.id)) {
      const incumbent = state.drivers[contract.driverId];
      const review = reviews.get(contract.driverId);
      if (!incumbent || !review || review.races < PROMOTION_FROM_ROUND) continue;
      if (review.headToHead > INCUMBENT_HEAD_TO_HEAD) continue;
      if (value < formValue(incumbent) + PROMOTION_MARGIN) continue;
      chances.push({ team, replaces: incumbent, appeal });
    }
  }
  const best = chances.sort((a, b) => b.appeal - a.appeal)[0];
  if (!best || !rng.chance(PROMOTION_CHANCE)) return;

  const salaryK = Math.round(salaryFor(driver) * (0.9 + best.appeal / 250) * reputationPay(reputationOf(state, career)));
  career.offers.push({ teamId: best.team.id, role: 'race', years: 1, salaryK, replaces: best.replaces.id });
  addNews(
    state,
    'contract',
    `${teamName(state, best.team.id)} want ${driverName(state, driver.id)} to replace ${driverName(state, best.replaces.id)} from the next race.`,
    [driver.id, best.replaces.id],
    [best.team.id],
  );
}

function snubPromotion(state: GameState, career: CareerState, teamId: string): void {
  career.promotionCooldowns = { ...career.promotionCooldowns, [teamId]: state.nextRound + PROMOTION_COOLDOWN_RACES };
}

/** Writes the offer's agreed terms into the signed contract. */
function signTerms(contract: Contract, offer: CareerOffer): void {
  contract.salaryK = offer.salaryK;
  if (offer.numberOne) contract.numberOne = true;
  if (offer.releaseClause) contract.releaseClause = true;
}

/** Takes a mid-season promotion: the driver races for the new team from the next round. */
function acceptPromotion(state: GameState, career: CareerState, driver: Driver, offer: CareerOffer, replaces: string): void {
  if (state.weekend) throw new Error('Finish the current weekend before changing teams');
  if (state.nextRound >= state.calendar.length) throw new Error('The season is over; that offer has lapsed');
  const seat = activeContracts(state, 'race').find((c) => c.teamId === offer.teamId && c.driverId === replaces);
  if (!seat) throw new Error('That seat is no longer free to take');
  const previous = activeContracts(state, 'race').find((c) => c.driverId === driver.id);
  placeDriver(state, driver.id, offer.teamId, replaces, offer.years);
  const contract = activeContracts(state, 'race').find((c) => c.driverId === driver.id);
  if (contract) signTerms(contract, offer);
  career.offers = career.offers.filter((o) => o !== offer && o.replaces === undefined);
  setCareerTargets(state);
  const swap = previous ? ` ${driverName(state, replaces)} takes the ${teamName(state, previous.teamId)} seat.` : '';
  addNews(
    state,
    'transfer',
    `${driverName(state, driver.id)} is promoted to ${teamName(state, offer.teamId)} for the rest of ${state.year}, replacing ${driverName(state, replaces)}.${swap}`,
    [driver.id, replaces],
    [offer.teamId],
  );
}

/**
 * Takes the chosen offer: a mid-season promotion moves the driver now; any
 * other offer is a deal from next season, ending any deal that covers it.
 */
export function acceptCareerOffer(state: GameState, index: number): void {
  const career = requireCareer(state);
  const offer = career.offers[index];
  const driver = state.drivers[career.driverId];
  if (!offer || !driver) throw new Error('That offer is no longer on the table');
  if (offer.replaces !== undefined) {
    acceptPromotion(state, career, driver, offer, offer.replaces);
    return;
  }
  const nextYear = state.year + 1;
  for (const c of state.contracts) {
    if (c.driverId === driver.id && c.endYear >= nextYear) endContract(c, nextYear);
  }
  const contract = signContract(state, driver, offer.teamId, offer.role, nextYear, nextYear + offer.years - 1);
  signTerms(contract, offer);
  career.offers = [];
  const role = offer.role === 'race' ? 'race driver' : 'reserve driver';
  addNews(state, 'transfer', `${driverName(state, driver.id)} signs for ${teamName(state, offer.teamId)} as ${role} from ${nextYear} (${offer.years}-year deal).`, [driver.id], [offer.teamId]);
}

/**
 * Turns an offer down. A team turned down for next season does not call
 * again this year; one whose promotion was turned down waits a few races.
 */
export function declineCareerOffer(state: GameState, index: number): void {
  const career = requireCareer(state);
  const offer = career.offers[index];
  if (!offer) throw new Error('That offer is no longer on the table');
  career.offers = career.offers.filter((o) => o !== offer);
  if (offer.replaces === undefined) career.declined = [...(career.declined ?? []), offer.teamId];
  else snubPromotion(state, career, offer.teamId);
}

/**
 * For a career driver who has already started an F1 race: what they are
 * set to do next season without a race seat ('reserve' or 'none'). Null
 * when they have a race seat for next season or have never raced in F1.
 */
export function careerSeatGap(state: GameState): 'reserve' | 'none' | null {
  const career = state.career;
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (!driver) return null;
  const nextYear = state.year + 1;
  const deals = state.contracts.filter((c) => c.driverId === driver.id && c.startYear <= nextYear && c.endYear >= nextYear);
  if (deals.some((c) => c.role === 'race')) return null;
  const racedBefore = careerTotals(fullCareer(state, driver)).starts > 0;
  const racedThisSeason = state.results.some((w) => w.race.entries.some((e) => e.driverId === driver.id));
  if (!racedBefore && !racedThisSeason) return null;
  return deals.some((c) => c.role === 'reserve') ? 'reserve' : 'none';
}

/**
 * True when the season is over, the career driver has no deal for next
 * season and offers for it are still on the table: the player must sign
 * one or decline them all before the winter runs. A driver retiring at the
 * end of the season owes nobody an answer.
 */
export function mustAnswerOffers(state: GameState): boolean {
  const career = state.career;
  if (!career || career.retirement || !career.offers.some((o) => o.replaces === undefined)) return false;
  const nextYear = state.year + 1;
  return !state.contracts.some((c) => c.driverId === career.driverId && c.startYear <= nextYear && c.endYear >= nextYear);
}
