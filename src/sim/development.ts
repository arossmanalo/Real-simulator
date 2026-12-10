import { getTrack } from '../data/tracks';
import { addNews, teamName } from './news';
import { managedTeamId } from './player';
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
  const playerTeam = managedTeamId(state);
  for (const team of Object.values(state.teams)) {
    if (!team.active) continue;
    team.devBank += developmentRate(team, state.year) * rng.range(0.7, 1.3);
    if (team.devBank < 1) continue;

    const chosen = team.id === playerTeam ? (state.manager?.devFocus ?? null) : null;
    const engineersPick = rng.weighted(UPGRADE_AREAS, (key) => (100 - team.car[key]) * demand[key]);
    const area = chosen && chosen !== 'pitCrew' ? chosen : engineersPick;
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
    if (playerTeam && state.manager) {
      addNews(
        state,
        'regulation',
        `New rules arrive in ${state.year + 1}. Rivals are moving people to their new cars: decide in Team HQ how much of your effort goes to next year.`,
        [],
        [playerTeam],
      );
    }
    for (const team of Object.values(state.teams)) {
      // The player decides their own split between this car and next year's.
      if (!team.active || team.id === playerTeam) continue;
      const position = order.indexOf(team.id) + 1 || order.length;
      team.nextYearFocus = position <= 2 ? rng.range(0.1, 0.25) : rng.range(0.3, 0.6);
      if (team.nextYearFocus >= 0.3) {
        addNews(state, 'regulation', `${teamName(state, team.id)} switch most of their resources to the ${state.year + 1} car.`, [], [team.id]);
      }
    }
  }
}

export type ConceptKind = 'nailed' | 'strong' | 'par' | 'missed';

/**
 * How a team's car concept for new regulations turns out. Any team can nail
 * the rules; switching early to the new car (nextYearFocus, 0 to 1) shifts the
 * odds towards a good concept, which is how teams out of contention catch up.
 */
const CONCEPT_OUTCOMES: { kind: ConceptKind; bonus: number; weight: (focus: number) => number }[] = [
  { kind: 'nailed', bonus: 10, weight: (focus) => 0.1 + 0.25 * focus },
  { kind: 'strong', bonus: 2.5, weight: () => 0.25 },
  { kind: 'par', bonus: 0, weight: () => 0.4 },
  { kind: 'missed', bonus: -5, weight: (focus) => 0.25 - 0.2 * focus },
];

export function rollConcept(focus: number, rng: Rng): { kind: ConceptKind; bonus: number } {
  const outcome = rng.weighted(CONCEPT_OUTCOMES, (o) => o.weight(focus));
  return { kind: outcome.kind, bonus: outcome.bonus };
}

/** Share of a team's lead over an average car that survives a regulation reset. */
const RESET_CARRY_OVER = 0.45;

/** Winters after a reset in which a team that got the rules wrong can still rework its car. */
const REWORK_WINTERS = 2;

/** Year of the most recent reset that is no more than REWORK_WINTERS seasons before nextYear. */
function recentReset(nextYear: number): number | null {
  for (let back = 1; back <= REWORK_WINTERS; back++) {
    if (isRegulationReset(nextYear - back)) return nextYear - back;
  }
  return null;
}

/**
 * Chance that a team well off the pace finds the right concept over a winter
 * early in a set of rules. Big technical departments find it more often, which
 * is how a top team can recover from one bad year.
 */
export function reworkChance(technicalStaff: number): number {
  return Math.min(0.6, Math.max(0.05, 0.15 + (technicalStaff - 75) * 0.025));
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
  const bestCar = Math.max(...active.map(averageCar));
  const resetYear = reset ? null : recentReset(nextYear);

  if (reset) addNews(state, 'regulation', `New technical regulations arrive for ${nextYear}: every car is a clean sheet.`);

  for (const team of active) {
    const strength = averageCar(team);
    if (reset) {
      const concept = rollConcept(team.nextYearFocus, rng);
      const base = 80 + (strength - 80) * RESET_CARRY_OVER + (team.staff.technical - 75) * 0.2 + concept.bonus + rng.normal(0, 1.5);
      if (concept.kind === 'nailed') {
        addNews(state, 'regulation', `Pre-season testing: ${teamName(state, team.id)} look to have nailed the ${nextYear} rules.`, [], [team.id]);
      } else if (concept.kind === 'missed') {
        addNews(state, 'regulation', `Pre-season testing: ${teamName(state, team.id)} are struggling with their ${nextYear} car.`, [], [team.id]);
      }
      for (const key of CAR_STAT_KEYS) {
        if (key === 'pitCrew') continue;
        team.car[key] = clampRating(base + rng.normal(0, 2.5) - (key === 'reliability' ? 6 : 0));
      }
    } else {
      // How well this winter's update works out, shared by every area of the car.
      let concept = rng.normal(0, 1.6);
      const gap = bestCar - strength;
      if (resetYear !== null && gap > 2.5 && rng.chance(reworkChance(team.staff.technical))) {
        concept += gap * rng.range(0.7, 1.05);
        addNews(state, 'regulation', `${teamName(state, team.id)} have found the answer to the ${resetYear} rules: their reworked car closes the gap to the front.`, [], [team.id]);
      }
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
