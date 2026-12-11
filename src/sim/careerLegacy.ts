import { careerTotals, fullCareer, type CareerTotals } from './career';
import { newManager } from './manager';
import { endContract } from './market';
import { addNews, driverName, teamName } from './news';
import { ageInSeason } from './ratings';
import { driverStandings } from './standings';
import { headToHeads } from './teamOrders';
import type { Driver, GameState, RetirementPlan, TeammateRecord } from './types';

export interface Milestone {
  label: string;
  /** Season it was reached; null while still to come. */
  year: number | null;
}

type Tally = CareerTotals & { points: number };

const MILESTONES: { label: string; reached: (t: Tally) => boolean }[] = [
  { label: 'First race', reached: (t) => t.starts >= 1 },
  { label: 'First points', reached: (t) => t.points > 0 },
  { label: 'First podium', reached: (t) => t.podiums >= 1 },
  { label: 'First pole', reached: (t) => t.poles >= 1 },
  { label: 'First win', reached: (t) => t.wins >= 1 },
  { label: 'World champion', reached: (t) => t.titles >= 1 },
  { label: '50 starts', reached: (t) => t.starts >= 50 },
  { label: '10 wins', reached: (t) => t.wins >= 10 },
  { label: '100 starts', reached: (t) => t.starts >= 100 },
];

/** The season under way, as a career row; titles only count once a season is over. */
function liveSeason(state: GameState, driverId: string): Tally & { year: number } {
  const row = driverStandings(state.results).find((r) => r.id === driverId);
  const starts = state.results.filter((w) => w.race.entries.some((e) => e.driverId === driverId)).length;
  return {
    year: state.year,
    starts,
    wins: row?.wins ?? 0,
    podiums: row?.podiums ?? 0,
    poles: row?.poles ?? 0,
    points: row?.points ?? 0,
    titles: 0,
  };
}

/**
 * The milestones of a driver's career and the season each came in, worked
 * out from their season log and the season under way.
 */
export function milestones(state: GameState, driver: Driver): Milestone[] {
  const seasons = fullCareer(state, driver).map((row) => ({ ...careerTotals([row]), points: row.points, year: row.year }));
  const finished = new Set(driver.career.map((c) => c.year));
  if (!finished.has(state.year) && driver.status !== 'retired') seasons.push(liveSeason(state, driver.id));
  const running: Tally = { starts: 0, wins: 0, podiums: 0, poles: 0, titles: 0, points: 0 };
  const reachedIn = new Map<string, number>();
  for (const season of seasons) {
    running.starts += season.starts;
    running.wins += season.wins;
    running.podiums += season.podiums;
    running.poles += season.poles;
    running.titles += season.titles;
    running.points += season.points;
    for (const m of MILESTONES) if (!reachedIn.has(m.label) && m.reached(running)) reachedIn.set(m.label, season.year);
  }
  return MILESTONES.map((m) => ({ label: m.label, year: reachedIn.get(m.label) ?? null }));
}

export interface TeammateHistory {
  records: TeammateRecord[];
  /** False when some raced seasons were logged before head-to-heads were kept. */
  complete: boolean;
}

/** A driver's record against every teammate, across finished seasons and the one under way. */
export function teammateHistory(state: GameState, driver: Driver): TeammateHistory {
  const totals = new Map<string, TeammateRecord>();
  const add = (r: TeammateRecord) => {
    const t = totals.get(r.driverId) ?? { driverId: r.driverId, races: 0, ahead: 0 };
    totals.set(r.driverId, { driverId: r.driverId, races: t.races + r.races, ahead: t.ahead + r.ahead });
  };
  for (const season of driver.career) for (const r of season.teammates ?? []) add(r);
  if (!driver.career.some((c) => c.year === state.year)) for (const r of headToHeads(state.results, driver.id)) add(r);
  const complete = driver.career.every((c) => c.starts === 0 || c.teammates !== undefined);
  return { records: [...totals.values()].sort((a, b) => b.races - a.races), complete };
}

/** Sets or clears the plan to retire at the end of this season. Nothing happens until the winter. */
export function setRetirement(state: GameState, plan: RetirementPlan | null): void {
  if (state.mode !== 'career' || !state.career) throw new Error('This save is not in career mode');
  state.career.retirement = plan;
}

/** The team the career driver last raced for this season, or else holds a deal with: the one they would run. */
export function lastTeamThisSeason(state: GameState, driverId: string): string | null {
  for (let i = state.results.length - 1; i >= 0; i--) {
    const entry = state.results[i]?.race.entries.find((e) => e.driverId === driverId);
    if (entry) return entry.teamId;
  }
  const deal = state.contracts.find((c) => c.driverId === driverId && c.startYear <= state.year && c.endYear >= state.year);
  return deal?.teamId ?? null;
}

/**
 * In the winter, after the season is recorded: a career driver who chose to
 * retire stops racing, and their seat goes to the driver market. Their
 * record stays with the driver.
 */
export function retireCareerDriver(state: GameState, nextYear: number): void {
  const career = state.career;
  const plan = career?.retirement;
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (state.mode !== 'career' || !career || !plan || !driver) return;

  const name = driverName(state, driver.id);
  const { starts, wins, titles } = careerTotals(fullCareer(state, driver));
  const summary = titles > 0 ? `${titles}× champion, ${wins} wins` : wins > 0 ? `${wins} wins` : `${starts} starts`;
  addNews(state, 'retirement', `${name} retires from F1 at ${ageInSeason(driver, state.year)} (${summary}).`, [driver.id]);
  driver.status = 'retired';
  for (const c of state.contracts) if (c.driverId === driver.id) endContract(c, nextYear);
  state.retiredCareers = [...(state.retiredCareers ?? []), { driverId: driver.id, year: state.year }];
}

/**
 * Later in the winter, once the driver market has filled the seats: the
 * retired driver takes over their last team as its principal, or the save
 * carries on in watch mode. It runs after the market so the team signs
 * drivers like any other this once, rather than being left to the player.
 */
export function beginRetirementPlan(state: GameState, nextYear: number): void {
  const career = state.career;
  const plan = career?.retirement;
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (state.mode !== 'career' || !career || !plan || !driver || driver.status !== 'retired') return;

  const name = driverName(state, driver.id);
  const teamId = lastTeamThisSeason(state, driver.id);
  state.career = null;
  state.raceCalls = {};
  if (plan === 'manager' && teamId && state.teams[teamId]?.active) {
    state.mode = 'manager';
    state.manager = newManager(`${driver.firstName} ${driver.lastName}`, teamId, nextYear);
    addNews(state, 'team', `${name} stays at ${teamName(state, teamId)} as team principal.`, [driver.id], [teamId]);
  } else {
    state.mode = 'watch';
  }
}
