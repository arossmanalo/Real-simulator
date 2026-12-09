import { getTrack } from '../data/tracks';
import { developCarsAfterWeekend } from './development';
import { currentEntrants } from './entrants';
import { considerMidSeasonDrops } from './midseason';
import { addNews, driverName, teamName } from './news';
import { Rng } from './rng';
import { rulesForYear } from './rules';
import { constructorStandings, driverStandings } from './standings';
import type { GameState, SeasonSummary } from './types';
import { runWeekend } from './weekend/weekend';

export function isSeasonComplete(state: GameState): boolean {
  return state.nextRound >= state.calendar.length;
}

/** Runs the next race weekend and returns the new state. */
export function playNextWeekend(prev: GameState): GameState {
  if (isSeasonComplete(prev)) throw new Error('The season is over; start the next season first');
  const state = structuredClone(prev);
  const round = state.calendar[state.nextRound];
  if (!round) throw new Error(`Round ${state.nextRound + 1} is missing from the calendar`);
  const rng = new Rng(state.rngState);

  const result = runWeekend({
    round,
    track: getTrack(round.trackId),
    entrants: currentEntrants(state),
    rules: rulesForYear(state.year),
    isFinalRound: state.nextRound === state.calendar.length - 1,
    weatherOverride: state.weatherOverrides[round.round] ?? null,
    rng,
  });
  state.results.push(result);
  delete state.weatherOverrides[round.round];

  state.nextRound++;
  const winner = result.race.entries[0];
  if (winner) {
    addNews(
      state,
      'race',
      `${driverName(state, winner.driverId)} wins the ${round.name} for ${teamName(state, winner.teamId)}.`,
      [winner.driverId],
      [winner.teamId],
    );
  }
  developCarsAfterWeekend(state, rng);
  considerMidSeasonDrops(state, rng);
  state.rngState = rng.state;
  return state;
}

export function playRestOfSeason(prev: GameState): GameState {
  let state = prev;
  while (!isSeasonComplete(state)) state = playNextWeekend(state);
  return state;
}

/** Compact record of a finished season, kept after the detailed results are dropped. */
export function summariseSeason(state: GameState): SeasonSummary {
  const drivers = driverStandings(state.results);
  const lastTeam = new Map<string, string>();
  for (const weekend of state.results) {
    for (const entry of weekend.race.entries) lastTeam.set(entry.driverId, entry.teamId);
  }
  return {
    year: state.year,
    driverStandings: drivers.map((row) => ({ ...row, teamId: lastTeam.get(row.id) ?? null })),
    constructorStandings: constructorStandings(state.results),
    winners: state.results.flatMap((w) => {
      const winner = w.race.entries[0];
      const pole = w.qualifying.entries[0];
      const round = state.calendar.find((r) => r.round === w.round);
      if (!winner || !pole || !round) return [];
      return [{
        round: w.round,
        trackId: w.trackId,
        name: round.name,
        driverId: winner.driverId,
        teamId: winner.teamId,
        poleId: pole.driverId,
      }];
    }),
    teamNames: Object.fromEntries(Object.values(state.teams).map((t) => [t.id, t.shortName])),
  };
}

/** Adds each driver's season to their career log. */
export function recordCareers(state: GameState, summary: SeasonSummary): void {
  const starts = new Map<string, number>();
  for (const weekend of state.results) {
    for (const entry of weekend.race.entries) starts.set(entry.driverId, (starts.get(entry.driverId) ?? 0) + 1);
  }
  summary.driverStandings.forEach((row, i) => {
    const driver = state.drivers[row.id];
    if (!driver) return;
    driver.career.push({
      year: state.year,
      teamId: row.teamId,
      starts: starts.get(row.id) ?? 0,
      wins: row.wins,
      podiums: row.podiums,
      poles: row.poles,
      points: row.points,
      championshipPosition: i + 1,
    });
  });
}

export function announceChampions(state: GameState, summary: SeasonSummary): void {
  const champion = summary.driverStandings[0];
  const constructor = summary.constructorStandings[0];
  if (champion) {
    addNews(state, 'race', `${driverName(state, champion.id)} is the ${state.year} world champion with ${champion.points} points.`, [champion.id]);
  }
  if (constructor) {
    addNews(state, 'race', `${teamName(state, constructor.id)} win the ${state.year} constructors' title.`, [], [constructor.id]);
  }
}
