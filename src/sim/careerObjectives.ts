import { activeContracts } from './entrants';
import { expectedPositions } from './manager';
import { endContract } from './market';
import { dropCareerDriver } from './midseason';
import { addNews, driverName, teamName } from './news';
import { careerDriverId } from './player';
import { overall } from './ratings';
import { swappedOnOrders, teamOrderOutcome } from './teamOrders';
import type { Rng } from './rng';
import type { CareerObjective, CareerOffer, CareerState, CareerTargets, Contract, Driver, GameState, WeekendResult } from './types';

/** Team confidence in a driver who has just joined, out of 100. */
export const STARTING_TEAM_CONFIDENCE = 60;
/** Below this the team looks to replace the driver during the season. */
export const DROP_CONFIDENCE = 20;
/** Below this at the end of a season the team ends any deal that runs on. */
export const RELEASE_CONFIDENCE = 30;
/** Below this the team will not renew an expiring deal. */
export const RENEWAL_CONFIDENCE = 40;
/** From this the team offers to extend the deal. */
export const EXTENSION_CONFIDENCE = 75;
/** Confidence gained or lost per objective met or missed at the end of a season. */
const OBJECTIVE_SWING = 8;
/** Confidence for letting the teammate by when told to. */
export const ORDERS_OBEYED = 2;
/**
 * Confidence for ignoring the order. It outweighs anything the extra place
 * can earn in the same race, so defying the team never pays with the team.
 */
export const ORDERS_IGNORED = -6;
/** A team gives a new driver this many races before it considers a drop. */
const DROP_FROM_ROUND = 5;
/** Chance per weekend that a team acts once confidence has fallen below the drop line. */
const DROP_CHANCE = 0.5;

/** A season's points a driver is expected to score, by the team's expected position. */
const EXPECTED_DRIVER_POINTS = [280, 200, 140, 95, 60, 35, 20, 12, 6, 3, 1];
/** Share of races a driver is expected to reach Q3 in, by the team's expected position. */
function q3Rate(expectedPosition: number): number | null {
  if (expectedPosition <= 2) return 0.85;
  if (expectedPosition <= 4) return 0.6;
  if (expectedPosition <= 6) return 0.35;
  if (expectedPosition <= 8) return 0.15;
  return null;
}
/** Share of races a backmarker is expected to finish. */
const FINISH_RATE = 0.75;

export type ObjectiveStatus = 'met' | 'onTrack' | 'behind' | 'missed';

export interface ObjectiveProgress {
  objective: CareerObjective;
  /** Head-to-head share for the teammate objective, a count otherwise. */
  value: number;
  /** Races counted so far for the targets' team. */
  races: number;
  status: ObjectiveStatus;
}

function seatThisYear(state: GameState, driverId: string): Contract | undefined {
  return activeContracts(state, 'race').find((c) => c.driverId === driverId);
}

function teammateOf(state: GameState, seat: Contract): Driver | undefined {
  const mate = activeContracts(state, 'race').find((c) => c.teamId === seat.teamId && c.driverId !== seat.driverId);
  return mate ? state.drivers[mate.driverId] : undefined;
}

/** Rounds a share to the nearest 5%. */
function roundShare(value: number): number {
  return Math.round(value * 20) / 20;
}

/** The objectives a team sets for the rest of the season, from where it expects to finish. */
export function objectivesFor(state: GameState, driver: Driver, seat: Contract, expectedPosition: number): CareerObjective[] {
  const racesLeft = state.calendar.length - state.nextRound;
  const share = racesLeft / Math.max(1, state.calendar.length);
  const mate = teammateOf(state, seat);
  // A driver rated well below their teammate is expected to lose to them, and to score less.
  const ratingEdge = mate ? overall(driver) - overall(mate) : 0;
  const expectedShare = Math.min(0.95, Math.max(0.05, 0.5 + ratingEdge * 0.04));
  const teammateTarget = Math.min(0.75, Math.max(0.1, roundShare(expectedShare - 0.05)));
  const scale = Math.min(1.5, Math.max(0.35, 1 + ratingEdge * 0.04));
  const basePoints = EXPECTED_DRIVER_POINTS[Math.min(expectedPosition, EXPECTED_DRIVER_POINTS.length) - 1] ?? 1;
  const objectives: CareerObjective[] = [
    { kind: 'teammate', target: seat.numberOne ? Math.max(0.6, teammateTarget) : teammateTarget },
    { kind: 'points', target: Math.max(1, Math.round(basePoints * share * 0.7 * scale)) },
  ];
  const rate = q3Rate(expectedPosition);
  if (rate !== null) objectives.push({ kind: 'q3', target: Math.max(1, Math.round(rate * racesLeft * scale)) });
  else objectives.push({ kind: 'finishes', target: Math.max(1, Math.round(FINISH_RATE * racesLeft)) });
  return objectives;
}

/**
 * Sets the career driver's objectives for the rest of the season with their
 * current team, or clears them without a race seat. A driver joining a new
 * team starts from fresh confidence; one staying on carries half of how far
 * they were from it into the new season.
 */
export function setCareerTargets(state: GameState): void {
  const career = state.career;
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (!career || !driver) return;
  const seat = seatThisYear(state, driver.id);
  if (!seat) {
    career.targets = null;
    return;
  }
  const sameTeam = career.targets?.teamId === seat.teamId;
  const confidence = career.confidence ?? STARTING_TEAM_CONFIDENCE;
  career.confidence = sameTeam ? Math.round(STARTING_TEAM_CONFIDENCE + (confidence - STARTING_TEAM_CONFIDENCE) / 2) : STARTING_TEAM_CONFIDENCE;
  const expectedPosition = expectedPositions(state).get(seat.teamId) ?? Object.keys(state.teams).length;
  career.targets = {
    teamId: seat.teamId,
    year: state.year,
    fromRound: state.nextRound,
    expectedPosition,
    objectives: objectivesFor(state, driver, seat, expectedPosition),
  };
}

/** True when the targets on record no longer describe the driver's current seat. */
function targetsOutOfDate(state: GameState, career: CareerState): boolean {
  const seat = seatThisYear(state, career.driverId);
  if (!seat) return career.targets !== null && career.targets !== undefined;
  return !career.targets || career.targets.teamId !== seat.teamId || career.targets.year !== state.year;
}

/** The weekends the targets cover in which the driver raced for that team. */
function coveredWeekends(state: GameState, targets: CareerTargets, driverId: string): WeekendResult[] {
  return state.results
    .slice(targets.fromRound)
    .filter((w) => w.race.entries.some((e) => e.driverId === driverId && e.teamId === targets.teamId));
}

/** How the driver is doing against each objective, worked out from the results. */
export function objectiveProgress(state: GameState, targets: CareerTargets, driverId: string): ObjectiveProgress[] {
  const weekends = coveredWeekends(state, targets, driverId);
  const plannedRaces = Math.max(1, state.calendar.length - targets.fromRound);
  const seasonOver = targets.year < state.year || state.nextRound >= state.calendar.length;
  const done = weekends.length;

  let ahead = 0;
  let compared = 0;
  let points = 0;
  let q3 = 0;
  let finishes = 0;
  for (const w of weekends) {
    const own = w.race.entries.find((e) => e.driverId === driverId);
    const mate = w.race.entries.find((e) => e.teamId === targets.teamId && e.driverId !== driverId);
    if (!own) continue;
    if (mate && !swappedOnOrders(w.race, driverId, mate.driverId)) {
      compared++;
      if (own.position < mate.position) ahead++;
    }
    points += own.points + (w.sprint?.entries.find((e) => e.driverId === driverId)?.points ?? 0);
    const quali = w.qualifying.entries.find((e) => e.driverId === driverId);
    if (quali && quali.position <= 10) q3++;
    if (own.status === 'finished') finishes++;
  }

  return targets.objectives.map((objective) => {
    if (objective.kind === 'teammate') {
      const share = compared > 0 ? ahead / compared : 0;
      const status: ObjectiveStatus = seasonOver
        ? share >= objective.target ? 'met' : 'missed'
        : compared < 3 || share >= objective.target ? 'onTrack' : 'behind';
      return { objective, value: share, races: done, status };
    }
    const value = objective.kind === 'points' ? points : objective.kind === 'q3' ? q3 : finishes;
    const status: ObjectiveStatus =
      value >= objective.target ? 'met' : seasonOver ? 'missed' : value >= (objective.target * done) / plannedRaces ? 'onTrack' : 'behind';
    return { objective, value, races: done, status };
  });
}

function clampConfidence(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** How one weekend moves the team's confidence in the career driver. */
export function weekendConfidenceChange(targets: CareerTargets, result: WeekendResult, driverId: string): number {
  const own = result.race.entries.find((e) => e.driverId === driverId && e.teamId === targets.teamId);
  if (!own) return 0;
  const mate = result.race.entries.find((e) => e.teamId === targets.teamId && e.driverId !== driverId);
  let change = 0;
  // Beating the teammate counts for more when the team did not expect it, and losing for less.
  const expected = targets.objectives.find((o) => o.kind === 'teammate')?.target ?? 0.5;
  if (mate && !swappedOnOrders(result.race, driverId, mate.driverId)) {
    change += own.position < mate.position ? 3 * (1 - expected) : -3 * expected;
  }
  const orders = teamOrderOutcome(result.race, driverId);
  if (orders === 'obeyed') change += ORDERS_OBEYED;
  if (orders === 'ignored') change += ORDERS_IGNORED;
  if (own.points > 0 && targets.expectedPosition >= 6) change += 1.5;
  if (own.points === 0 && targets.expectedPosition <= 3) change -= 1.5;
  if (own.retirementReason === 'Accident') change -= 3;
  return change;
}

/**
 * After each weekend: keeps the objectives in step with the driver's seat,
 * moves the team's confidence with the result, and lets a team that has
 * lost faith replace the driver.
 */
export function updateCareerStanding(state: GameState, result: WeekendResult, rng: Rng): void {
  const career = state.career;
  const id = careerDriverId(state);
  if (!career || !id) return;
  const targets = career.targets;
  if (targets && targets.year === state.year) {
    career.confidence = clampConfidence((career.confidence ?? STARTING_TEAM_CONFIDENCE) + weekendConfidenceChange(targets, result, id));
  }
  if (targetsOutOfDate(state, career)) setCareerTargets(state);

  const roundsLeft = state.calendar.length - state.nextRound;
  const confidence = career.confidence ?? STARTING_TEAM_CONFIDENCE;
  const current = career.targets;
  if (!current || confidence >= DROP_CONFIDENCE || roundsLeft < 3) return;
  if (coveredWeekends(state, current, id).length < DROP_FROM_ROUND || !rng.chance(DROP_CHANCE)) return;
  dropCareerDriver(state, current.teamId);
  career.declined = [...(career.declined ?? []), current.teamId];
  setCareerTargets(state);
}

/**
 * The team's verdict once the season is over: each objective met raises
 * confidence and each one missed lowers it. A team that has run out of
 * faith ends a deal that would run into next season.
 */
export function reviewCareerSeason(state: GameState): void {
  const career = state.career;
  const id = careerDriverId(state);
  const targets = career?.targets;
  if (!career || !id || !targets || targets.year !== state.year) return;
  const progress = objectiveProgress(state, targets, id);
  const met = progress.filter((p) => p.status === 'met').length;
  const missed = progress.length - met;
  const confidence = clampConfidence((career.confidence ?? STARTING_TEAM_CONFIDENCE) + (met - missed) * OBJECTIVE_SWING);
  career.confidence = confidence;
  const team = teamName(state, targets.teamId);
  addNews(state, 'contract', `${team} review ${driverName(state, id)}'s season: ${met} of ${progress.length} objectives met (team confidence ${confidence}).`, [id], [targets.teamId]);

  const nextYear = state.year + 1;
  const runsOn = state.contracts.find(
    (c) => c.driverId === id && c.teamId === targets.teamId && c.role === 'race' && c.endYear >= nextYear && c.startYear <= state.year,
  );
  if (runsOn && confidence < RELEASE_CONFIDENCE) {
    endContract(runsOn, state.year);
    career.declined = [...(career.declined ?? []), targets.teamId];
    addNews(state, 'drop', `${team} end ${driverName(state, id)}'s contract a year early after a season below their targets.`, [id], [targets.teamId]);
  }
}

/**
 * How the current team's confidence shapes its offer for next season: a
 * team that has lost faith does not renew, and one that is delighted offers
 * an extension even with a year still to run.
 */
export function ownTeamOffer(state: GameState, career: CareerState, interested: CareerOffer[]): CareerOffer[] {
  const nextYear = state.year + 1;
  const seat = seatThisYear(state, career.driverId);
  const confidence = career.confidence ?? STARTING_TEAM_CONFIDENCE;
  if (!seat || career.targets?.teamId !== seat.teamId) return interested;
  if (confidence < RENEWAL_CONFIDENCE) return interested.filter((o) => o.teamId !== seat.teamId);
  if (confidence < EXTENSION_CONFIDENCE || seat.endYear > nextYear || interested.some((o) => o.teamId === seat.teamId)) {
    return interested;
  }
  const extension: CareerOffer = { teamId: seat.teamId, role: 'race', years: 2, salaryK: Math.round(seat.salaryK * 1.15) };
  return [...interested, extension];
}
