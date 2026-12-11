import { getTrack } from '../data/tracks';
import { learnFromWeekend } from './aging';
import { considerCareerPromotion, updateNextSeasonOffers } from './careerMode';
import { reviewCareerSeason, updateCareerStanding } from './careerObjectives';
import { updateCareerMedia } from './careerMedia';
import { updateTeammateBond } from './careerTeam';
import { developCarsAfterWeekend } from './development';
import { runFeederRound } from './feeder';
import { currentEntrants } from './entrants';
import { considerMidSeasonDrops } from './midseason';
import { addNews, driverName, teamName } from './news';
import { Rng } from './rng';
import { rulesForYear } from './rules';
import { constructorStandings, driverStandings } from './standings';
import { headToHeads } from './teamOrders';
import type { CalendarRound, GameState, SeasonSummary, SessionId, WeekendInProgress } from './types';
import { rollWeekendForm } from './weekend/entrant';
import {
  emptySessions,
  runSession,
  weekendResult,
  weekendSessions,
  type WeekendInput,
} from './weekend/weekend';

export function isSeasonComplete(state: GameState): boolean {
  return state.nextRound >= state.calendar.length;
}

function weekendInput(state: GameState, rng: Rng): WeekendInput {
  const round = state.calendar[state.nextRound];
  if (!round) throw new Error(`Round ${state.nextRound + 1} is missing from the calendar`);
  return {
    round,
    track: getTrack(round.trackId),
    entrants: currentEntrants(state),
    rules: rulesForYear(state.year),
    isFinalRound: state.nextRound === state.calendar.length - 1,
    weatherOverride: state.weatherOverrides[round.round] ?? null,
    rng,
  };
}

/** The next round's timetable, in running order. */
export function sessionsForNextRound(state: GameState): SessionId[] {
  const round = state.calendar[state.nextRound];
  return round ? weekendSessions(round, rulesForYear(state.year)) : [];
}

/** The session the player can run next, or null once all have run. */
export function nextSession(state: GameState): SessionId | null {
  const weekend = state.weekend;
  const done = weekend?.done ?? [];
  return sessionsForNextRound(state).find((id) => !done.includes(id) && id !== weekend?.watching) ?? null;
}

/** Opens the next weekend: rolls each team's form for it. Does nothing if one is open. */
function openWeekend(state: GameState, input: WeekendInput): WeekendInProgress {
  if (state.weekend) return state.weekend;
  const weekend: WeekendInProgress = {
    round: input.round.round,
    form: rollWeekendForm(input.entrants, input.rng),
    ...emptySessions(),
    done: [],
    watching: null,
  };
  state.weekend = weekend;
  return weekend;
}

/** Stores the finished weekend and runs everything that follows a race. */
function closeWeekend(state: GameState, weekend: WeekendInProgress, round: CalendarRound, rng: Rng): void {
  const result = weekendResult(round, weekend);
  state.results.push(result);
  delete state.weatherOverrides[round.round];
  state.weekend = null;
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
  learnFromWeekend(state, result, rng);
  runFeederRound(state, state.nextRound - 1, rng);
  developCarsAfterWeekend(state, rng);
  considerMidSeasonDrops(state, rng);
  updateTeammateBond(state, result);
  updateCareerMedia(state, result);
  updateCareerStanding(state, result, rng);
  if (isSeasonComplete(state)) reviewCareerSeason(state);
  considerCareerPromotion(state, rng);
  updateNextSeasonOffers(state, rng);
}

/** Marks a session finished; finishing the race closes the weekend. */
function finishSession(state: GameState, weekend: WeekendInProgress, id: SessionId, input: WeekendInput): void {
  weekend.done.push(id);
  if (id === 'race') closeWeekend(state, weekend, input.round, input.rng);
}

export interface SessionOptions {
  /**
   * Keep the result hidden while the player watches it live. Only the sprint
   * and the race can be watched.
   */
  watch: boolean;
}

type Step = (state: GameState, input: WeekendInput) => void;

/** Applies a weekend step to a copy of the state, threading the random stream through. */
function step(prev: GameState, apply: Step): GameState {
  if (isSeasonComplete(prev)) throw new Error('The season is over; start the next season first');
  const state = structuredClone(prev);
  const rng = new Rng(state.rngState);
  apply(state, weekendInput(state, rng));
  state.rngState = rng.state;
  return state;
}

const runNext = (options: SessionOptions): Step => (state, input) => {
  const weekend = openWeekend(state, input);
  if (weekend.watching) throw new Error('Finish watching the current session first');
  const id = nextSession(state);
  if (!id) throw new Error('Every session of this weekend has run');
  runSession(id, input, weekend.form, weekend);
  if (options.watch && (id === 'sprint' || id === 'race')) weekend.watching = id;
  else finishSession(state, weekend, id, input);
};

const reveal: Step = (state, input) => {
  const weekend = state.weekend;
  if (!weekend?.watching) return;
  const id = weekend.watching;
  weekend.watching = null;
  finishSession(state, weekend, id, input);
};

/** Runs the next session of the weekend, opening the weekend if needed. */
export function runNextSession(prev: GameState, options: SessionOptions): GameState {
  return step(prev, runNext(options));
}

/** Skips the next session. Only practice can be skipped; it decides nothing. */
export function skipNextSession(prev: GameState): GameState {
  return step(prev, (state, input) => {
    const weekend = openWeekend(state, input);
    const id = nextSession(state);
    if (!id || !id.startsWith('fp')) throw new Error('Only practice sessions can be skipped');
    weekend.done.push(id);
  });
}

/** Ends the live view of a session and reveals its result. */
export function revealWatchedSession(prev: GameState): GameState {
  if (!prev.weekend?.watching) return prev;
  return step(prev, reveal);
}

/** Runs whatever is left of the next weekend and closes it. */
export function playNextWeekend(prev: GameState): GameState {
  return step(prev, (state, input) => {
    const round = state.nextRound;
    reveal(state, input);
    while (state.nextRound === round) runNext({ watch: false })(state, input);
  });
}

export function playRestOfSeason(prev: GameState): GameState {
  let state = prev;
  while (!isSeasonComplete(state)) state = playNextWeekend(state);
  return state;
}

/** True when a mid-season offer is waiting for the career driver's answer. */
export function hasPendingPromotion(state: GameState): boolean {
  return state.mode === 'career' && (state.career?.offers.some((o) => o.replaces !== undefined) ?? false);
}

/** Identifies an offer across weekends, whatever its terms after talks. */
function offerKeys(state: GameState): Set<string> {
  return new Set((state.career?.offers ?? []).map((o) => `${o.teamId}|${o.role}|${o.replaces ?? ''}`));
}

/**
 * Plays the rest of the season, but stops after a weekend that brings the
 * career driver a new offer of any kind, so the player sees it before it can
 * lapse or be withdrawn.
 */
export function playUntilDecision(prev: GameState): GameState {
  let state = prev;
  while (!isSeasonComplete(state)) {
    const before = offerKeys(state);
    state = playNextWeekend(state);
    if (hasPendingPromotion(state)) break;
    if ([...offerKeys(state)].some((key) => !before.has(key))) break;
  }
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
      teammates: headToHeads(state.results, row.id),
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
