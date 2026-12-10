import { careerTotals, fullCareer } from './career';
import { addNews, driverName, teamName } from './news';
import { careerDriverId, managedTeamId } from './player';
import { salaryFor } from './newGame';
import { ageInSeason, overall } from './ratings';
import type { Rng } from './rng';
import type { Contract, Driver, GameState, Team } from './types';
import { driverValue, headToHeadSurplus, reviewSeason, teamDesirability, type SeasonReview } from './valuation';

/** Teams will not sign a race driver below this value while better options exist. */
const MIN_RACE_VALUE = 70;
const MAX_MARKET_PASSES = 3;

function contractsCovering(state: GameState, year: number, role?: Contract['role']): Contract[] {
  return state.contracts.filter((c) => c.startYear <= year && c.endYear >= year && (role === undefined || c.role === role));
}

function nextContractId(state: GameState): string {
  let max = 0;
  for (const c of state.contracts) max = Math.max(max, Number(c.id.slice(1)) || 0);
  return `c${max + 1}`;
}

export function signContract(
  state: GameState,
  driver: Driver,
  teamId: string,
  role: Contract['role'],
  startYear: number,
  endYear: number,
): Contract {
  const contract: Contract = {
    id: nextContractId(state),
    driverId: driver.id,
    teamId,
    role,
    startYear,
    endYear,
    salaryK: role === 'race' ? salaryFor(driver) : 300,
  };
  state.contracts.push(contract);
  return contract;
}

/** Ends a contract so it no longer covers `fromYear` or later. */
export function endContract(contract: Contract, fromYear: number): void {
  contract.endYear = Math.min(contract.endYear, fromYear - 1);
}

function juniorLinked(state: GameState, driverId: string, team: Team, year: number): boolean {
  const relatedTeams = new Set([team.id]);
  for (const t of Object.values(state.teams)) {
    if (t.juniorOf === team.id) relatedTeams.add(t.id);
    if (team.juniorOf && (t.id === team.juniorOf || t.juniorOf === team.juniorOf)) relatedTeams.add(t.id);
  }
  return contractsCovering(state, year).some((c) => c.driverId === driverId && relatedTeams.has(c.teamId));
}

// ---------------------------------------------------------------------------
// Retirements

export function retireDrivers(state: GameState, nextYear: number, rng: Rng): void {
  const playerDriver = careerDriverId(state);
  for (const driver of Object.values(state.drivers)) {
    // The player decides when their own driver retires.
    if (driver.status === 'retired' || driver.status === 'junior' || driver.id === playerDriver) continue;
    const age = ageInSeason(driver, nextYear);
    const rating = overall(driver);
    const underContract = contractsCovering(state, nextYear, 'race').some((c) => c.driverId === driver.id);
    let chance = 0;
    if (age >= 40) chance = underContract ? 0.3 : 0.7;
    else if (age >= 36 && rating < 86) chance = underContract ? 0.1 : 0.4;
    else if (age >= 33 && rating < 78) chance = underContract ? 0.05 : 0.4;
    const record = careerTotals(fullCareer(state, driver));
    if (!underContract && record.starts > 0 && age >= 25 && driver.seasonsWithoutSeat >= 2) chance = Math.max(chance, 0.6);
    if (!rng.chance(chance)) continue;

    driver.status = 'retired';
    for (const c of state.contracts) if (c.driverId === driver.id) endContract(c, nextYear);
    const { starts, wins, titles } = record;
    if (starts > 0) {
      const summary = titles > 0 ? `${titles}× champion, ${wins} wins` : wins > 0 ? `${wins} wins` : `${starts} starts`;
      addNews(state, 'retirement', `${driverName(state, driver.id)} retires from F1 at ${age} (${summary}).`, [driver.id]);
    } else if (driver.career.length > 0 || driver.isReal) {
      addNews(state, 'retirement', `${driverName(state, driver.id)} retires at ${age}.`, [driver.id]);
    }
  }
}

// ---------------------------------------------------------------------------
// End-of-season driver market

interface Candidate {
  driver: Driver;
  review: SeasonReview | undefined;
  /** Team the driver raced for this season, if any. */
  previousTeamId: string | null;
  /** Contract still running elsewhere that a move would buy out. */
  contractToBuyOut: Contract | null;
}

function teamValuation(state: GameState, team: Team, c: Candidate, nextYear: number): number {
  let value = driverValue(c.driver, nextYear, c.review);
  if (c.previousTeamId === team.id) value += (c.review ? headToHeadSurplus(c.review) : 0) >= -0.15 ? 3 : -4;
  if (juniorLinked(state, c.driver.id, team, state.year)) value += 4;
  if (salaryFor(c.driver) > team.budgetM * 1000 * 0.4) value -= 15;
  return value;
}

function driverPreference(state: GameState, team: Team, c: Candidate, desirability: Map<string, number>): number {
  let score = desirability.get(team.id) ?? 50;
  if (c.previousTeamId === team.id) score += 4;
  if (juniorLinked(state, c.driver.id, team, state.year)) score += 6;
  return score;
}

function contractLength(driver: Driver, value: number, nextYear: number, rng: Rng): number {
  const age = ageInSeason(driver, nextYear);
  if (age >= 34) return 1;
  if (value >= 88) return rng.int(2, 4);
  return rng.int(1, 3);
}

/**
 * Deferred acceptance: drivers propose to the seats they like best, each
 * team keeps the best drivers who proposed and rejects the rest. Returns
 * driver id → team id.
 */
function matchSeats(
  state: GameState,
  candidates: Candidate[],
  openSeats: Map<string, number>,
  nextYear: number,
  rng: Rng,
): Map<string, string> {
  const desirability = new Map<string, number>();
  for (const team of Object.values(state.teams)) if (team.active) desirability.set(team.id, teamDesirability(team, state));

  const teamValue = new Map<string, number>();
  const key = (teamId: string, driverId: string) => `${teamId}|${driverId}`;
  const prefs = new Map<string, string[]>();
  for (const c of candidates) {
    const scored = [...openSeats.keys()].map((teamId) => {
      const team = state.teams[teamId];
      if (!team) throw new Error(`Unknown team ${teamId}`);
      teamValue.set(key(teamId, c.driver.id), teamValuation(state, team, c, nextYear) + rng.normal(0, 1.5));
      return { teamId, score: driverPreference(state, team, c, desirability) + rng.normal(0, 3) };
    });
    prefs.set(c.driver.id, scored.sort((a, b) => b.score - a.score).map((s) => s.teamId));
  }

  const held = new Map<string, string[]>();
  for (const teamId of openSeats.keys()) held.set(teamId, []);
  const nextChoice = new Map<string, number>();
  const queue = candidates.map((c) => c.driver.id);

  while (queue.length > 0) {
    const driverId = queue.shift();
    if (driverId === undefined) break;
    const list = prefs.get(driverId) ?? [];
    const index = nextChoice.get(driverId) ?? 0;
    const teamId = list[index];
    if (teamId === undefined) continue;
    nextChoice.set(driverId, index + 1);
    const value = teamValue.get(key(teamId, driverId)) ?? 0;
    if (value < MIN_RACE_VALUE) {
      queue.push(driverId);
      continue;
    }
    const holding = held.get(teamId) ?? [];
    holding.push(driverId);
    holding.sort((a, b) => (teamValue.get(key(teamId, b)) ?? 0) - (teamValue.get(key(teamId, a)) ?? 0));
    const capacity = openSeats.get(teamId) ?? 0;
    while (holding.length > capacity) {
      const rejected = holding.pop();
      if (rejected !== undefined) queue.push(rejected);
    }
    held.set(teamId, holding);
  }

  const assignment = new Map<string, string>();
  for (const [teamId, drivers] of held) for (const d of drivers) assignment.set(d, teamId);

  // Seats nobody good enough wanted go to the best driver still available.
  for (const [teamId, capacity] of openSeats) {
    let filled = held.get(teamId)?.length ?? 0;
    while (filled < capacity) {
      const best = candidates
        .filter((c) => !assignment.has(c.driver.id) && c.contractToBuyOut === null)
        .sort((a, b) => (teamValue.get(key(teamId, b.driver.id)) ?? 0) - (teamValue.get(key(teamId, a.driver.id)) ?? 0))[0];
      if (!best) break;
      assignment.set(best.driver.id, teamId);
      filled++;
    }
  }
  return assignment;
}

function isEligibleRookie(driver: Driver, year: number): boolean {
  return ageInSeason(driver, year) >= 18 && overall(driver) >= 66;
}

export function runDriverMarket(state: GameState, nextYear: number, rng: Rng): void {
  const reviews = reviewSeason(state.results, state.drivers);
  const activeTeams = Object.values(state.teams).filter((t) => t.active);
  const desirability = new Map(activeTeams.map((t) => [t.id, teamDesirability(t, state)]));
  // The player's team signs its own drivers; the AI market leaves its seats alone.
  const playerTeam = managedTeamId(state);
  // The career driver moves only through offers they accept.
  const careerDriver = careerDriverId(state);

  // Teams release drivers who were clearly beaten, even with time left on the deal.
  for (const contract of contractsCovering(state, nextYear, 'race')) {
    if (contract.teamId === playerTeam) continue;
    // A deal the career driver signed for next season is not torn up the same winter.
    if (contract.driverId === careerDriver && contract.startYear >= nextYear) continue;
    const review = reviews.get(contract.driverId);
    if (!review || review.races < 10 || review.teamId !== contract.teamId) continue;
    if (review.headToHead <= 0.2 && review.points < review.teammatePoints * 0.35 && rng.chance(0.5)) {
      endContract(contract, nextYear);
      addNews(
        state,
        'drop',
        `${teamName(state, contract.teamId)} release ${driverName(state, contract.driverId)} with time left on the contract (beaten ${review.headToHeadText} by teammate).`,
        [contract.driverId],
        [contract.teamId],
      );
    }
  }

  // Strong drivers stuck in weak cars look for a way out of their deal.
  const bestDesirability = Math.max(...desirability.values());
  const buyOuts = new Map<string, Contract>();
  for (const contract of contractsCovering(state, nextYear, 'race')) {
    const driver = state.drivers[contract.driverId];
    if (!driver || contract.endYear < nextYear || contract.teamId === playerTeam || driver.id === careerDriver) continue;
    const value = driverValue(driver, nextYear, reviews.get(driver.id));
    const own = desirability.get(contract.teamId) ?? 0;
    if (value >= 88 && bestDesirability - own >= 25 && rng.chance(0.4)) buyOuts.set(driver.id, contract);
  }

  for (let pass = 0; pass < MAX_MARKET_PASSES; pass++) {
    const seated = new Set(contractsCovering(state, nextYear, 'race').map((c) => c.driverId));
    const openSeats = new Map<string, number>();
    for (const team of activeTeams) {
      if (team.id === playerTeam) continue;
      const taken = contractsCovering(state, nextYear, 'race').filter((c) => c.teamId === team.id).length;
      if (taken < 2) openSeats.set(team.id, 2 - taken);
    }
    if (openSeats.size === 0) break;

    const candidates: Candidate[] = [];
    for (const driver of Object.values(state.drivers)) {
      if (driver.status === 'retired' || driver.id === careerDriver) continue;
      const review = reviews.get(driver.id);
      // Buy-outs only happen in the first pass, so later passes refill the seats they open.
      const buyOut = pass === 0 ? (buyOuts.get(driver.id) ?? null) : null;
      if (seated.has(driver.id) && !buyOut) continue;
      if (driver.status === 'junior' && !isEligibleRookie(driver, nextYear)) continue;
      candidates.push({ driver, review, previousTeamId: review?.teamId ?? null, contractToBuyOut: buyOut });
    }

    const assignment = matchSeats(state, candidates, openSeats, nextYear, rng);
    let reopened = false;
    for (const [driverId, teamId] of assignment) {
      const driver = state.drivers[driverId];
      const candidate = candidates.find((c) => c.driver.id === driverId);
      if (!driver || !candidate) continue;
      if (candidate.contractToBuyOut) {
        if (candidate.contractToBuyOut.teamId === teamId) continue;
        endContract(candidate.contractToBuyOut, nextYear);
        reopened = true;
      }
      const value = driverValue(driver, nextYear, candidate.review);
      const length = contractLength(driver, value, nextYear, rng);
      const contract = signContract(state, driver, teamId, 'race', nextYear, nextYear + length - 1);
      for (const c of contractsCovering(state, nextYear, 'reserve')) if (c.driverId === driverId) endContract(c, nextYear);
      announceSigning(state, driver, candidate, teamId, contract);
    }
    if (!reopened) break;
  }
  fillEmptySeats(state, nextYear, rng);

  // Everyone who raced this season but has no seat for next season.
  const seatedNext = new Set(contractsCovering(state, nextYear, 'race').map((c) => c.driverId));
  for (const review of reviews.values()) {
    if (seatedNext.has(review.driverId)) continue;
    const driver = state.drivers[review.driverId];
    if (!driver || driver.status === 'retired') continue;
    addNews(state, 'transfer', `${driverName(state, driver.id)} is left without a race seat for ${nextYear}.`, [driver.id], [review.teamId]);
  }
}

/** Last resort: any seat still empty goes to the best driver not already racing. */
function fillEmptySeats(state: GameState, nextYear: number, rng: Rng): void {
  const careerDriver = careerDriverId(state);
  for (const team of Object.values(state.teams)) {
    if (!team.active) continue;
    let taken = contractsCovering(state, nextYear, 'race').filter((c) => c.teamId === team.id).length;
    while (taken < 2) {
      const seated = new Set(contractsCovering(state, nextYear, 'race').map((c) => c.driverId));
      const best = Object.values(state.drivers)
        .filter((d) => d.status !== 'retired' && d.id !== careerDriver && !seated.has(d.id) && ageInSeason(d, nextYear) >= 18)
        .sort((a, b) => overall(b) - overall(a))[0];
      if (!best) throw new Error(`No driver is available to fill a seat at ${team.id}`);
      signContract(state, best, team.id, 'race', nextYear, nextYear + rng.int(0, 1));
      addNews(state, 'transfer', `${driverName(state, best.id)} signs for ${teamName(state, team.id)} to complete the ${nextYear} line-up.`, [best.id], [team.id]);
      taken++;
    }
  }
}

function announceSigning(state: GameState, driver: Driver, candidate: Candidate, teamId: string, contract: Contract): void {
  const years = contract.endYear - contract.startYear + 1;
  const deal = `${years}-year deal`;
  const team = teamName(state, teamId);
  const name = driverName(state, driver.id);
  const { starts } = careerTotals(fullCareer(state, driver));
  if (candidate.previousTeamId === teamId) {
    addNews(state, 'contract', `${name} stays at ${team} on a new ${deal}.`, [driver.id], [teamId]);
  } else if (candidate.contractToBuyOut) {
    const from = teamName(state, candidate.contractToBuyOut.teamId);
    addNews(state, 'transfer', `${team} buy ${name} out of the ${from} contract: ${deal}.`, [driver.id], [teamId, candidate.contractToBuyOut.teamId]);
  } else if (candidate.previousTeamId) {
    const from = teamName(state, candidate.previousTeamId);
    addNews(state, 'transfer', `${name} leaves ${from} for ${team} on a ${deal}.`, [driver.id], [teamId, candidate.previousTeamId]);
  } else if (starts === 0 && driver.status !== 'free') {
    addNews(state, 'rookie', `${team} hand ${name} an F1 debut on a ${deal}.`, [driver.id], [teamId]);
  } else {
    addNews(state, 'transfer', `${name} returns to the grid with ${team} on a ${deal}.`, [driver.id], [teamId]);
  }
}

/** Every team keeps one reserve driver on a one-year deal. */
export function signReserves(state: GameState, nextYear: number): void {
  const reviews = reviewSeason(state.results, state.drivers);
  // The career driver signs only offers they accept.
  const careerDriver = careerDriverId(state);
  for (const team of Object.values(state.teams)) {
    if (!team.active) continue;
    if (contractsCovering(state, nextYear, 'reserve').some((c) => c.teamId === team.id)) continue;
    const taken = new Set(contractsCovering(state, nextYear).map((c) => c.driverId));
    const best = Object.values(state.drivers)
      .filter((d) => d.status !== 'retired' && d.id !== careerDriver && !taken.has(d.id) && ageInSeason(d, nextYear) <= 30)
      .filter((d) => d.status !== 'junior' || isEligibleRookie(d, nextYear))
      .sort((a, b) => driverValue(b, nextYear, reviews.get(b.id)) - driverValue(a, nextYear, reviews.get(a.id)))[0];
    if (best) signContract(state, best, team.id, 'reserve', nextYear, nextYear);
  }
}

/** Sets each driver's status from the contracts that cover the given year. */
export function refreshStatuses(state: GameState, year: number): void {
  const race = new Set(contractsCovering(state, year, 'race').map((c) => c.driverId));
  const reserve = new Set(contractsCovering(state, year, 'reserve').map((c) => c.driverId));
  for (const driver of Object.values(state.drivers)) {
    if (driver.status === 'retired') continue;
    const hadSeat = driver.status === 'racing';
    if (race.has(driver.id)) {
      driver.status = 'racing';
      driver.seasonsWithoutSeat = 0;
    } else if (reserve.has(driver.id)) {
      driver.status = 'reserve';
      driver.seasonsWithoutSeat++;
    } else if (driver.status === 'junior' && driver.career.every((c) => c.starts === 0)) {
      driver.status = 'junior';
    } else {
      driver.status = 'free';
      driver.seasonsWithoutSeat = hadSeat ? 1 : driver.seasonsWithoutSeat + 1;
    }
  }
}
