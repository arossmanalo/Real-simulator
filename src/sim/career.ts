import { realSeasonsOf } from '../data/careers';
import type { CareerSeason, Driver, GameState } from './types';

/** One season of a driver's career, real or simulated. */
export interface CareerRow extends CareerSeason {
  /** Team name as it raced in real life; null for simulated seasons, which carry a teamId. */
  realTeamName: string | null;
  real: boolean;
}

export interface CareerTotals {
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  titles: number;
}

/**
 * A driver's whole career, oldest season first: real F1 seasons before the
 * save's start year, then the seasons simulated in this save.
 */
export function fullCareer(state: Pick<GameState, 'startYear'>, driver: Driver): CareerRow[] {
  const real: CareerRow[] = driver.isReal
    ? realSeasonsOf(driver.id)
        .filter((s) => s.year < state.startYear)
        .map((s) => ({
          year: s.year,
          teamId: null,
          realTeamName: s.team,
          starts: s.races,
          wins: s.wins,
          podiums: s.podiums,
          poles: s.poles,
          points: s.points,
          championshipPosition: s.position,
          real: true,
        }))
    : [];
  const simulated: CareerRow[] = driver.career.map((c) => ({ ...c, realTeamName: null, real: false }));
  return [...real, ...simulated];
}

export function careerTotals(rows: CareerRow[]): CareerTotals {
  return rows.reduce<CareerTotals>(
    (t, c) => ({
      starts: t.starts + c.starts,
      wins: t.wins + c.wins,
      podiums: t.podiums + c.podiums,
      poles: t.poles + c.poles,
      titles: t.titles + (c.championshipPosition === 1 && c.starts > 0 ? 1 : 0),
    }),
    { starts: 0, wins: 0, podiums: 0, poles: 0, titles: 0 },
  );
}
