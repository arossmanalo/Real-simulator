import { activeContracts } from './entrants';
import { placeDriver } from './godMode';
import { endContract, signContract } from './market';
import { salaryFor } from './newGame';
import { addNews, driverName, teamName } from './news';
import { managedTeamId } from './player';
import { ageInSeason, clampRating } from './ratings';
import type { Rng } from './rng';
import { constructorStandings } from './standings';
import type { CarStatKey, Contract, Driver, GameState, ManagerState, RaceCall, Team } from './types';
import { carStrength, driverValue, reviewSeason, teamDesirability } from './valuation';

/** Confidence the board starts with, and the level at which it sacks the manager. */
export const STARTING_CONFIDENCE = 60;
export const SACKING_CONFIDENCE = 25;
/** The board never sacks a manager after their first season in charge. */
const PROBATION_SEASONS = 1;
/** Team budgets cannot be spent below this, in millions. */
export const BUDGET_FLOOR_M = 60;
/** Most of a team's budget a single driver's salary may take. */
export const MAX_SALARY_SHARE = 0.4;
/** Reputation an out-of-work manager wins back each winter. */
export const UNEMPLOYED_RECOVERY = 6;

export function newManager(name: string, teamId: string, year: number): ManagerState {
  return {
    name: name.trim() || 'Team principal',
    teamId,
    sinceYear: year,
    reputation: 50,
    confidence: STARTING_CONFIDENCE,
    expectedPosition: null,
    devFocus: null,
    offers: [],
  };
}

function requireManager(state: GameState): ManagerState {
  if (state.mode !== 'manager' || !state.manager) throw new Error('This save is not in team manager mode');
  return state.manager;
}

function requireTeam(state: GameState): Team {
  const teamId = managedTeamId(state);
  const team = teamId ? state.teams[teamId] : undefined;
  if (!team) throw new Error('You are not running a team right now');
  return team;
}

/** Where each active team should finish on car strength alone, 1 = best car. */
export function expectedPositions(state: GameState): Map<string, number> {
  const ranked = Object.values(state.teams)
    .filter((t) => t.active)
    .sort((a, b) => carStrength(b, state) + b.reputation * 0.05 - (carStrength(a, state) + a.reputation * 0.05));
  return new Map(ranked.map((t, i) => [t.id, i + 1]));
}

/** Records the board's target for the season that is about to start. */
export function setBoardTarget(state: GameState): void {
  const manager = state.manager;
  if (state.mode !== 'manager' || !manager) return;
  manager.expectedPosition = manager.teamId ? (expectedPositions(state).get(manager.teamId) ?? null) : null;
}

/**
 * The board's verdict on the season just finished: confidence and the
 * player's reputation move with the result against the target. A manager
 * whose board runs out of patience is sacked.
 */
export function reviewManagerSeason(state: GameState): void {
  const manager = state.manager;
  if (state.mode !== 'manager' || !manager?.teamId) return;
  const teamId = manager.teamId;
  const order = constructorStandings(state.results).map((r) => r.id);
  const actual = order.indexOf(teamId) + 1 || order.length;
  const expected = manager.expectedPosition ?? actual;
  const beat = expected - actual;
  const titleBonus = actual === 1 ? 15 : 0;
  manager.confidence = clampRating(manager.confidence + beat * 10 + titleBonus);
  manager.reputation = clampRating(manager.reputation + beat * 3 + titleBonus / 3);
  const team = teamName(state, teamId);
  const verdict = beat > 0 ? 'beat' : beat < 0 ? 'fell short of' : 'matched';
  addNews(state, 'team', `${team} finish P${actual}; the board targeted P${expected}. ${manager.name} ${verdict} the target.`, [], [teamId]);

  const seasonsInCharge = state.year - manager.sinceYear + 1;
  if (manager.confidence < SACKING_CONFIDENCE && seasonsInCharge > PROBATION_SEASONS) {
    addNews(state, 'team', `${team} sack team principal ${manager.name} after P${actual}.`, [], [teamId]);
    manager.teamId = null;
    manager.reputation = clampRating(manager.reputation - 5);
    manager.confidence = STARTING_CONFIDENCE;
    manager.expectedPosition = null;
    manager.devFocus = null;
  }
}

/**
 * Job offers over the winter. A manager without a team hears from teams
 * whose standing matches their reputation, or from nobody after a poor
 * record. A manager in work is sometimes approached by a bigger team.
 */
export function makeJobOffers(state: GameState, rng: Rng): void {
  const manager = state.manager;
  if (state.mode !== 'manager' || !manager) return;
  const current = manager.teamId;
  // A season away lets a bad record fade, so nobody is shut out for good.
  if (!current) manager.reputation = clampRating(manager.reputation + UNEMPLOYED_RECOVERY);
  const teams = Object.values(state.teams).filter((t) => t.active && t.id !== current);
  // A strong record opens doors at teams with a higher reputation; the
  // smallest teams will always talk to an out-of-work principal.
  const reach = manager.reputation + 20;
  const smallest = [...teams].sort((a, b) => a.reputation - b.reputation).slice(0, 2).map((t) => t.id);
  const willing = teams.filter((t) => t.reputation <= reach || (!current && smallest.includes(t.id)));
  let count = 0;
  if (!current) count = manager.reputation < 30 ? rng.int(0, 1) : rng.int(1, 3);
  else if (manager.reputation >= 65 && rng.chance(0.35)) count = 1;

  const picks: string[] = [];
  const pool = current
    ? willing.filter((t) => t.reputation > (state.teams[current]?.reputation ?? 0))
    : willing;
  while (picks.length < count && picks.length < pool.length) {
    const pick = rng.weighted(pool.filter((t) => !picks.includes(t.id)), (t) => 1 + t.reputation / 20);
    picks.push(pick.id);
  }
  manager.offers = picks;
  for (const id of picks) addNews(state, 'team', `${teamName(state, id)} approach ${manager.name} about the team principal job.`, [], [id]);
}

export function acceptJobOffer(state: GameState, teamId: string): void {
  const manager = requireManager(state);
  if (!manager.offers.includes(teamId)) throw new Error('That team has not offered you a job');
  if (!state.teams[teamId]?.active) throw new Error('That team is no longer on the grid');
  const previous = manager.teamId;
  manager.teamId = teamId;
  manager.sinceYear = state.nextRound >= state.calendar.length ? state.year + 1 : state.year;
  manager.offers = [];
  manager.confidence = STARTING_CONFIDENCE;
  manager.devFocus = null;
  manager.expectedPosition = expectedPositions(state).get(teamId) ?? null;
  for (const id of Object.keys(state.raceCalls)) delete state.raceCalls[id];
  addNews(
    state,
    'team',
    `${manager.name} takes charge of ${teamName(state, teamId)}${previous ? `, leaving ${teamName(state, previous)}` : ''}.`,
    [],
    [teamId],
  );
}

export function declineJobOffers(state: GameState): void {
  requireManager(state).offers = [];
}

// ---------------------------------------------------------------------------
// Drivers

/** The season a new signing starts: next year once this season is over or under way. */
export function signingYear(state: GameState): number {
  return state.year + 1;
}

function contractsFor(state: GameState, year: number, filter: (c: Contract) => boolean): Contract[] {
  return state.contracts.filter((c) => c.startYear <= year && c.endYear >= year && filter(c));
}

export interface SigningTarget {
  driver: Driver;
  value: number;
  /** Salary the driver expects, in thousands. */
  askingK: number;
  /** Team holding the driver for the signing year, if any; signing them means a buy-out. */
  contractedTo: string | null;
  buyOutM: number;
}

/** Fee to release a driver from the rest of a contract: half the salary still owed, in millions. */
export function buyOutFeeM(contract: Contract, fromYear: number): number {
  const years = Math.max(0, contract.endYear - fromYear + 1);
  return Math.round((contract.salaryK * years * 0.5) / 100) / 10;
}

/** Drivers the player's team could sign for the signing year, best first. */
export function signingTargets(state: GameState): SigningTarget[] {
  const team = requireTeam(state);
  const year = signingYear(state);
  const reviews = reviewSeason(state.results, state.drivers);
  const ownNext = new Set(contractsFor(state, year, (c) => c.teamId === team.id && c.role === 'race').map((c) => c.driverId));
  return Object.values(state.drivers)
    .filter((d) => d.status !== 'retired' && !ownNext.has(d.id) && ageInSeason(d, year) >= 18)
    .map((driver) => {
      const held = contractsFor(state, year, (c) => c.driverId === driver.id && c.role === 'race')[0];
      return {
        driver,
        value: Math.round(driverValue(driver, year, reviews.get(driver.id))),
        askingK: salaryFor(driver),
        contractedTo: held?.teamId ?? null,
        buyOutM: held ? buyOutFeeM(held, year) : 0,
      };
    })
    .sort((a, b) => b.value - a.value);
}

/**
 * Pay above what the driver asks for comes out of the budget at signing, so
 * outbidding rivals has a real cost. Salaries themselves are not modelled.
 */
export function signingBonusM(driver: Driver, salaryK: number, years: number): number {
  return Math.round((Math.max(0, salaryK - salaryFor(driver)) * years) / 100) / 10;
}

export interface OfferResult {
  accepted: boolean;
  message: string;
}

/**
 * How keen a driver is on the team, against how much the driver thinks they
 * are worth. Positive means they would sign.
 */
export function offerAppeal(state: GameState, team: Team, driver: Driver, salaryK: number): number {
  const year = signingYear(state);
  const value = driverValue(driver, year, reviewSeason(state.results, state.drivers).get(driver.id));
  const required = Math.max(0, (value - 70) * 1.3 + 35);
  const pay = (salaryK / salaryFor(driver) - 1) * 20;
  const loyalty = activeContracts(state).some((c) => c.driverId === driver.id && c.teamId === team.id) ? 5 : 0;
  return teamDesirability(team, state) + Math.max(-30, Math.min(15, pay)) + loyalty - required;
}

/**
 * Offers a race seat for the signing year. The driver answers at once. A
 * driver already signed elsewhere for that year is bought out if they say yes.
 */
export function offerContract(state: GameState, driverId: string, years: number, salaryK: number): OfferResult {
  const team = requireTeam(state);
  const driver = state.drivers[driverId];
  if (!driver || driver.status === 'retired') throw new Error('That driver is not available');
  const year = signingYear(state);
  const seats = contractsFor(state, year, (c) => c.teamId === team.id && c.role === 'race');
  if (seats.some((c) => c.driverId === driverId)) return { accepted: false, message: `${driverName(state, driverId)} is already signed for ${year}.` };
  if (seats.length >= 2) return { accepted: false, message: `Both ${year} race seats are taken. Release a driver for ${year} first.` };
  if (salaryK > team.budgetM * 1000 * MAX_SALARY_SHARE) {
    return { accepted: false, message: `The board will not pay more than ${Math.round(MAX_SALARY_SHARE * 100)}% of the budget to one driver.` };
  }
  const length = Math.max(1, Math.min(5, Math.round(years)));
  const held = contractsFor(state, year, (c) => c.driverId === driverId && c.role === 'race')[0];
  const fee = held ? buyOutFeeM(held, year) : 0;
  const bonus = signingBonusM(driver, salaryK, length);
  const cost = Math.round((fee + bonus) * 10) / 10;
  if (team.budgetM - cost < BUDGET_FLOOR_M) {
    return { accepted: false, message: `The $${cost}M up front would take the budget below $${BUDGET_FLOOR_M}M.` };
  }

  const appeal = offerAppeal(state, team, driver, salaryK);
  const name = driverName(state, driverId);
  if (appeal < 0) {
    const reason = appeal > -10 ? 'a little more money or a stronger car' : 'a front-running team';
    return { accepted: false, message: `${name} turns the offer down. They are holding out for ${reason}.` };
  }
  if (held) endContract(held, year);
  team.budgetM = Math.round((team.budgetM - cost) * 10) / 10;
  for (const c of contractsFor(state, year, (c) => c.driverId === driverId && c.role === 'reserve')) endContract(c, year);
  const contract = signContract(state, driver, team.id, 'race', year, year + length - 1);
  contract.salaryK = Math.round(salaryK);
  addNews(
    state,
    'transfer',
    `${teamName(state, team.id)} sign ${name} for ${year} on a ${length}-year deal${held ? `, buying out the ${teamName(state, held.teamId)} contract for $${fee}M` : ''}.`,
    [driverId],
    [team.id],
  );
  const upFront = cost > 0 ? ` $${cost}M paid up front.` : '';
  return { accepted: true, message: `${name} signs a ${length}-year deal from ${year}.${upFront}` };
}

/** How many race drivers the player's team has signed for the signing year. */
export function signedForNextSeason(state: GameState): number {
  const teamId = managedTeamId(state);
  if (!teamId) return 2;
  return contractsFor(state, signingYear(state), (c) => c.teamId === teamId && c.role === 'race').length;
}

/** Ends one of the player's contracts before the signing year, paying off what is left. */
export function releaseForNextSeason(state: GameState, contractId: string): OfferResult {
  const team = requireTeam(state);
  const contract = state.contracts.find((c) => c.id === contractId && c.teamId === team.id);
  if (!contract) throw new Error('That contract is not with your team');
  const year = signingYear(state);
  if (contract.endYear < year) return { accepted: false, message: 'That contract already ends this season.' };
  const fee = buyOutFeeM(contract, year);
  if (team.budgetM - fee < BUDGET_FLOOR_M) {
    return { accepted: false, message: `The $${fee}M settlement would take the budget below $${BUDGET_FLOOR_M}M.` };
  }
  endContract(contract, year);
  team.budgetM = Math.round((team.budgetM - fee) * 10) / 10;
  addNews(state, 'drop', `${teamName(state, team.id)} will not keep ${driverName(state, contract.driverId)} for ${year} (settlement $${fee}M).`, [contract.driverId], [team.id]);
  return { accepted: true, message: `Released from ${year}, settlement $${fee}M.` };
}

/** Drivers who can take a race seat straight away: the team's reserves and free agents. */
export function swapCandidates(state: GameState): Driver[] {
  const team = requireTeam(state);
  const seated = new Set(activeContracts(state, 'race').map((c) => c.driverId));
  const reserves = new Set(activeContracts(state, 'reserve').filter((c) => c.teamId === team.id).map((c) => c.driverId));
  return Object.values(state.drivers)
    .filter((d) => !seated.has(d.id) && (reserves.has(d.id) || d.status === 'free') && ageInSeason(d, state.year) >= 18)
    .sort((a, b) => driverValue(b, state.year, undefined) - driverValue(a, state.year, undefined));
}

/** Mid-season change: a reserve or free agent replaces one of the race drivers for the rest of the season. */
export function swapDriverNow(state: GameState, incomingId: string, outgoingId: string): OfferResult {
  const team = requireTeam(state);
  if (state.nextRound >= state.calendar.length) throw new Error('The season is over; sign drivers for next season instead');
  if (state.weekend) throw new Error('Finish the current weekend before changing drivers');
  if (!swapCandidates(state).some((d) => d.id === incomingId)) throw new Error('That driver cannot race for you right now');
  const seat = activeContracts(state, 'race').find((c) => c.teamId === team.id && c.driverId === outgoingId);
  if (!seat) throw new Error('That driver does not race for you');
  const fee = buyOutFeeM(seat, state.year + 1);
  if (team.budgetM - fee < BUDGET_FLOOR_M) {
    return { accepted: false, message: `The $${fee}M settlement would take the budget below $${BUDGET_FLOOR_M}M.` };
  }
  placeDriver(state, incomingId, team.id, outgoingId, 0);
  team.budgetM = Math.round((team.budgetM - fee) * 10) / 10;
  addNews(
    state,
    'drop',
    `${teamName(state, team.id)} replace ${driverName(state, outgoingId)} with ${driverName(state, incomingId)} for the rest of ${state.year}.`,
    [outgoingId, incomingId],
    [team.id],
  );
  const settlement = fee > 0 ? ` Settlement for the rest of the contract: $${fee}M.` : '';
  return { accepted: true, message: `${driverName(state, incomingId)} races for you from the next round.${settlement}` };
}

// ---------------------------------------------------------------------------
// Car, budget and staff

export function setDevelopmentFocus(state: GameState, area: CarStatKey | null): void {
  requireTeam(state);
  requireManager(state).devFocus = area;
}

/** Share of development moved to next year's car; only allowed when new rules are coming. */
export const MAX_NEXT_YEAR_FOCUS = 0.7;

export function setNextYearFocus(state: GameState, share: number): void {
  const team = requireTeam(state);
  team.nextYearFocus = Math.max(0, Math.min(MAX_NEXT_YEAR_FOCUS, share));
}

export type StaffKind = 'technical' | 'operations';

/** Cost in millions of one round of hiring; good people get dearer near the top. */
export function staffHireCostM(team: Team, kind: StaffKind): number {
  return Math.round(5 + Math.max(0, team.staff[kind] - 70) * 0.5);
}

export function staffHireGain(team: Team, kind: StaffKind): number {
  return team.staff[kind] >= 90 ? 1 : 2;
}

export function hireStaff(state: GameState, kind: StaffKind): OfferResult {
  const team = requireTeam(state);
  if (team.staff[kind] >= 99) return { accepted: false, message: 'That department is already the best in the paddock.' };
  const cost = staffHireCostM(team, kind);
  if (team.budgetM - cost < BUDGET_FLOOR_M) return { accepted: false, message: `Not enough budget: hiring costs $${cost}M.` };
  const gain = staffHireGain(team, kind);
  team.budgetM -= cost;
  team.staff[kind] = clampRating(team.staff[kind] + gain);
  return { accepted: true, message: `${kind === 'technical' ? 'Technical' : 'Operations'} staff +${gain} for $${cost}M.` };
}

// ---------------------------------------------------------------------------
// Race instructions

export function setRaceCall(state: GameState, driverId: string, call: RaceCall): void {
  const ownCar =
    (state.mode === 'manager' && activeContracts(state, 'race').some((c) => c.driverId === driverId && c.teamId === managedTeamId(state))) ||
    (state.mode === 'career' && state.career?.driverId === driverId);
  if (!ownCar) throw new Error('You can only give instructions to your own cars');
  state.raceCalls[driverId] = call;
}
