import { getTrack } from '../data/tracks';
import { addNews, teamName } from './news';
import { clampRating } from './ratings';
import type { Rng } from './rng';
import { isRegulationReset, rulesForYear } from './rules';
import { constructorStandings } from './standings';
import { CAR_STAT_KEYS, type CarStatKey, type GameState, type Team } from './types';

/** Spending above this (millions) counts for nothing once the cost cap applies. */
function costCapM(year: number): number {
  return year >= 2026 ? 215 : 145;
}

/** Development points a team earns per race weekend. */
export function developmentRate(team: Team, year: number): number {
  const budget = rulesForYear(year).costCap ? Math.min(team.budgetM, costCapM(year)) : team.budgetM;
  const budgetScale = year >= 2021 ? costCapM(year) : 300;
  return (0.1 + 0.3 * (budget / budgetScale) * (team.staff.technical / 100)) * (1 - team.nextYearFocus);
}

/** Gains shrink as a stat nears the ceiling of the current rules. */
function diminishing(stat: number): number {
  const room = Math.max(0, 1 - (stat - 60) / 42);
  return room ** 1.5;
}

const UPGRADE_AREAS: CarStatKey[] = ['highSpeedDownforce', 'lowSpeedGrip', 'traction', 'dragEfficiency', 'tyreWear', 'reliability'];

const AREA_LABEL: Record<CarStatKey, string> = {
  highSpeedDownforce: 'high-speed downforce',
  lowSpeedGrip: 'low-speed grip',
  traction: 'traction',
  dragEfficiency: 'drag efficiency',
  tyreWear: 'tyre wear',
  reliability: 'reliability',
  pitCrew: 'pit crew',
};

/** How much the next few circuits reward each area, so teams build for what is coming. */
function upcomingDemand(state: GameState): Record<CarStatKey, number> {
  const demand: Record<CarStatKey, number> = {
    highSpeedDownforce: 1, lowSpeedGrip: 1, traction: 1, dragEfficiency: 1, tyreWear: 1, reliability: 1, pitCrew: 0,
  };
  for (const round of state.calendar.slice(state.nextRound, state.nextRound + 4)) {
    const w = getTrack(round.trackId).weights;
    demand.highSpeedDownforce += w.highSpeed * 0.3;
    demand.lowSpeedGrip += w.lowSpeed * 0.3;
    demand.traction += w.traction * 0.3;
    demand.dragEfficiency += w.drag * 0.3;
  }
  return demand;
}

/**
 * After each weekend, teams bank development points; when a package is ready
 * they bring it, aimed at their weakest areas and the circuits ahead.
 * Some packages fail to deliver.
 */
export function developCarsAfterWeekend(state: GameState, rng: Rng): void {
  const demand = upcomingDemand(state);
  for (const team of Object.values(state.teams)) {
    if (!team.active) continue;
    team.devBank += developmentRate(team, state.year) * rng.range(0.7, 1.3);
    if (team.devBank < 1) continue;

    const area = rng.weighted(UPGRADE_AREAS, (key) => (100 - team.car[key]) * demand[key]);
    const points = team.devBank;
    team.devBank = 0;
    let delta = 0;
    let note: string;
    const roll = rng.next();
    if (roll < 0.12) {
      note = 'did not work as expected and was withdrawn';
    } else {
      delta = Math.round(points * 2.2 * diminishing(team.car[area]) * rng.range(0.5, 1.3) * 10) / 10;
      note = delta >= 1.5 ? 'a big step forward' : 'a small gain';
    }
    team.car[area] = Math.min(99, team.car[area] + delta);
    team.upgrades.push({ year: state.year, round: state.nextRound, area, delta, note });
    addNews(state, 'upgrade', `${teamName(state, team.id)} upgrade ${AREA_LABEL[area]}: ${note}${delta > 0 ? ` (+${delta.toFixed(1)})` : ''}.`, [], [team.id]);
  }

  // Mid-season, teams out of contention move people to next year's car when big rule changes are coming.
  const half = Math.floor(state.calendar.length / 2);
  if (state.nextRound === half && isRegulationReset(state.year + 1)) {
    const order = constructorStandings(state.results).map((r) => r.id);
    for (const team of Object.values(state.teams)) {
      if (!team.active) continue;
      const position = order.indexOf(team.id) + 1 || order.length;
      team.nextYearFocus = position <= 2 ? rng.range(0.1, 0.25) : rng.range(0.3, 0.6);
      if (team.nextYearFocus >= 0.3) {
        addNews(state, 'regulation', `${teamName(state, team.id)} switch most of their resources to the ${state.year + 1} car.`, [], [team.id]);
      }
    }
  }
}

function averageCar(team: Team): number {
  return CAR_STAT_KEYS.reduce((s, k) => s + team.car[k], 0) / CAR_STAT_KEYS.length;
}

/**
 * Winter changes to cars, engines, budgets and reputation. With a regulation
 * reset, every car is rebuilt: strong teams usually stay strong but the order
 * can shuffle, and teams that focused early on the new car gain an edge.
 */
export function evolveTeamsForNewSeason(state: GameState, nextYear: number, rng: Rng): void {
  const active = Object.values(state.teams).filter((t) => t.active);
  const order = constructorStandings(state.results).map((r) => r.id);
  const reset = isRegulationReset(nextYear);
  const fieldAverage = active.reduce((s, t) => s + averageCar(t), 0) / Math.max(1, active.length);

  if (reset) addNews(state, 'regulation', `New technical regulations arrive for ${nextYear}: every car is a clean sheet.`);

  for (const team of active) {
    const strength = averageCar(team);
    // How well this winter's car concept works out, shared by every area of the car.
    const concept = rng.normal(0, reset ? 3.5 : 1.6);
    if (reset) {
      const base = 80 + (strength - 80) * 0.3 + (team.staff.technical - 75) * 0.2 + team.nextYearFocus * 8 + concept;
      for (const key of CAR_STAT_KEYS) {
        if (key === 'pitCrew') continue;
        team.car[key] = clampRating(base + rng.normal(0, 2.5) - (key === 'reliability' ? 6 : 0));
      }
    } else {
      for (const key of CAR_STAT_KEYS) {
        if (key === 'pitCrew') continue;
        const carryOver = team.car[key] + (fieldAverage - strength) * 0.15 + concept + rng.normal(0, 1);
        team.car[key] = Math.round(Math.min(97, Math.max(55, carryOver)) * 10) / 10;
      }
    }
    team.car.pitCrew = clampRating(team.car.pitCrew + (team.staff.operations - team.car.pitCrew) * 0.2 + rng.normal(0, 1));
    team.nextYearFocus = 0;
    team.devBank = 0;

    const position = order.indexOf(team.id) + 1 || active.length;
    const prizeM = Math.round((active.length + 1 - position) * 4 + rng.normal(0, 5));
    team.budgetM = Math.max(60, Math.min(400, team.budgetM + prizeM - 18));
    const expectedReputation = 95 - (position - 1) * 6;
    team.reputation = clampRating(team.reputation + (expectedReputation - team.reputation) * 0.25);
    team.staff.technical = clampRating(team.staff.technical + (team.budgetM > 200 ? 1 : -0.5) + rng.normal(0, 1.5));
    team.staff.operations = clampRating(team.staff.operations + rng.normal(0, 1.2));
  }

  for (const engine of Object.values(state.engines)) {
    if (reset) {
      engine.power = clampRating(85 + (engine.power - 85) * 0.3 + rng.normal(0, 4));
      engine.reliability = clampRating(72 + rng.normal(0, 6));
    } else {
      engine.power = clampRating(engine.power + (96 - engine.power) * 0.15 * rng.range(0.3, 1.5) + rng.normal(0, 1));
      engine.reliability = clampRating(engine.reliability + (96 - engine.reliability) * 0.2 * rng.range(0.3, 1.5));
    }
  }
}
