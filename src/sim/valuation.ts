import { CAR_STAT_KEYS, type Driver, type GameState, type Team, type WeekendResult } from './types';
import { ageInSeason, overall } from './ratings';
import { constructorStandings } from './standings';
import { swappedOnOrders } from './teamOrders';

/** How a driver did against their teammate this season. */
export interface SeasonReview {
  driverId: string;
  teamId: string;
  races: number;
  points: number;
  teammatePoints: number;
  /** Share of head-to-head race finishes ahead of the teammate, 0–1. */
  headToHead: number;
  /**
   * Head-to-head share the two drivers' ratings predicted, so losing to a
   * much better teammate does not count as failing.
   */
  expectedHeadToHead: number;
  /** Races the teammate was beaten / races compared, e.g. "3–14". */
  headToHeadText: string;
  dnfs: number;
}

/** Rating gap that makes a driver beat their teammate about 73% of the time. */
const HEAD_TO_HEAD_SCALE = 3.5;

function expectedShare(driver: Driver | undefined, mate: Driver | undefined): number {
  if (!driver || !mate) return 0.5;
  return 1 / (1 + Math.exp(-(overall(driver) - overall(mate)) / HEAD_TO_HEAD_SCALE));
}

/** How far a driver beat (positive) or fell short of (negative) the expected head-to-head. */
export function headToHeadSurplus(review: SeasonReview): number {
  return review.headToHead - review.expectedHeadToHead;
}

export function reviewSeason(results: WeekendResult[], drivers: Record<string, Driver>): Map<string, SeasonReview> {
  const reviews = new Map<string, SeasonReview>();
  const ahead = new Map<string, number>();
  const compared = new Map<string, number>();
  const expected = new Map<string, number>();
  for (const weekend of results) {
    const entries = weekend.race.entries;
    for (const e of entries) {
      let r = reviews.get(e.driverId);
      if (!r) {
        r = {
          driverId: e.driverId,
          teamId: e.teamId,
          races: 0,
          points: 0,
          teammatePoints: 0,
          headToHead: 0.5,
          expectedHeadToHead: 0.5,
          headToHeadText: '',
          dnfs: 0,
        };
        reviews.set(e.driverId, r);
      }
      r.teamId = e.teamId;
      r.races++;
      r.points += e.points;
      if (e.status === 'dnf') r.dnfs++;
      const mate = entries.find((o) => o.teamId === e.teamId && o.driverId !== e.driverId);
      if (!mate) continue;
      r.teammatePoints += mate.points;
      if (swappedOnOrders(weekend.race, e.driverId, mate.driverId)) continue;
      compared.set(e.driverId, (compared.get(e.driverId) ?? 0) + 1);
      const share = expectedShare(drivers[e.driverId], drivers[mate.driverId]);
      expected.set(e.driverId, (expected.get(e.driverId) ?? 0) + share);
      if (e.position < mate.position) ahead.set(e.driverId, (ahead.get(e.driverId) ?? 0) + 1);
    }
    for (const e of weekend.sprint?.entries ?? []) {
      const r = reviews.get(e.driverId);
      if (r) r.points += e.points;
      const mate = weekend.sprint?.entries.find((o) => o.teamId === e.teamId && o.driverId !== e.driverId);
      if (r && mate) r.teammatePoints += mate.points;
    }
  }
  for (const r of reviews.values()) {
    const n = compared.get(r.driverId) ?? 0;
    const won = ahead.get(r.driverId) ?? 0;
    r.headToHead = n > 0 ? won / n : 0.5;
    r.expectedHeadToHead = n > 0 ? (expected.get(r.driverId) ?? 0) / n : 0.5;
    r.headToHeadText = `${won}–${n - won}`;
  }
  return reviews;
}

/**
 * What a team thinks a driver is worth: current level, plus upside for the
 * young, minus a penalty for drivers getting old, adjusted by how they did
 * against their teammate compared with what their ratings predicted.
 */
export function driverValue(driver: Driver, year: number, review: SeasonReview | undefined): number {
  const age = ageInSeason(driver, year);
  const current = overall(driver);
  const upside = age < 25 ? Math.max(0, driver.hidden.potential - current) * 0.45 : 0;
  const agePenalty = age > 33 ? (age - 33) * 1.5 : 0;
  const form = review && review.races >= 5 ? headToHeadSurplus(review) * 8 : 0;
  return current + upside - agePenalty + form;
}

export function carStrength(team: Team, state: GameState): number {
  const chassis = CAR_STAT_KEYS.reduce((s, k) => s + team.car[k], 0) / CAR_STAT_KEYS.length;
  const power = state.engines[team.engineId]?.power ?? 80;
  return chassis * 0.75 + power * 0.25;
}

/** How attractive a seat at this team looks to a driver, mostly recent results. */
export function teamDesirability(team: Team, state: GameState): number {
  const activeTeams = Object.values(state.teams).filter((t) => t.active);
  const active = activeTeams.length;
  // Before the first race there are no results: judge teams on the cars they built.
  const order =
    state.results.length > 0
      ? constructorStandings(state.results).map((r) => r.id)
      : [...activeTeams].sort((a, b) => carStrength(b, state) - carStrength(a, state)).map((t) => t.id);
  const position = order.indexOf(team.id) + 1 || active;
  const results = 100 - ((position - 1) / Math.max(1, active - 1)) * 60;
  return results * 0.55 + team.reputation * 0.25 + (carStrength(team, state) - 60) * 0.5;
}
