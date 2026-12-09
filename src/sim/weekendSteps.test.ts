import { describe, expect, it } from 'vitest';
import { currentEntrants } from './entrants';
import { placeDriver } from './godMode';
import { createNewGame } from './newGame';
import {
  nextSession,
  playNextWeekend,
  revealWatchedSession,
  runNextSession,
  sessionsForNextRound,
  skipNextSession,
} from './season';
import type { GameState } from './types';

function game(year: number): GameState {
  return createNewGame({ startYear: year, seedText: 'steps', name: 'S', id: 's', createdAt: '' });
}

/** Moves the season to its first sprint weekend without running any rounds. */
function atFirstSprint(state: GameState): GameState {
  const index = state.calendar.findIndex((r) => r.sprint);
  if (index === -1) throw new Error('No sprint round');
  return { ...state, nextRound: index };
}

function stepThrough(state: GameState): GameState {
  let current = state;
  const round = current.nextRound;
  while (current.nextRound === round) current = runNextSession(current, { watch: false });
  return current;
}

describe('session-by-session weekend', () => {
  it('follows each era’s timetable', () => {
    expect(sessionsForNextRound(game(2014))).toEqual(['fp1', 'fp2', 'fp3', 'qualifying', 'race']);
    expect(sessionsForNextRound(atFirstSprint(game(2021)))).toEqual(['fp1', 'qualifying', 'fp2', 'sprint', 'race']);
    expect(sessionsForNextRound(atFirstSprint(game(2023)))).toEqual(
      ['fp1', 'qualifying', 'sprintQualifying', 'sprint', 'race'],
    );
    expect(sessionsForNextRound(atFirstSprint(game(2025)))).toEqual(
      ['fp1', 'sprintQualifying', 'sprint', 'qualifying', 'race'],
    );
  });

  it('gives the same weekend stepped one session at a time as run in one go', () => {
    for (const start of [game(2014), atFirstSprint(game(2021)), atFirstSprint(game(2025))]) {
      const oneGo = playNextWeekend(start);
      const stepped = stepThrough(start);
      expect(stepped.results).toEqual(oneGo.results);
      expect(stepped.rngState).toBe(oneGo.rngState);
      expect(stepped.weekend).toBeNull();
    }
  });

  it('keeps the race out of the results while it is being watched', () => {
    let state = game(2014);
    while (nextSession(state) !== 'race') state = runNextSession(state, { watch: false });
    const watching = runNextSession(state, { watch: true });
    expect(watching.weekend?.watching).toBe('race');
    expect(watching.weekend?.race).not.toBeNull();
    expect(watching.results).toHaveLength(0);
    expect(watching.nextRound).toBe(0);
    expect(() => runNextSession(watching, { watch: false })).toThrow(/Finish watching/);

    const revealed = revealWatchedSession(watching);
    expect(revealed.results).toHaveLength(1);
    expect(revealed.results[0]?.race).toEqual(watching.weekend?.race);
    expect(revealed.nextRound).toBe(1);
    expect(revealed.weekend).toBeNull();
  });

  it('finishes a weekend left mid-watch when the whole weekend is played', () => {
    let state = game(2014);
    while (nextSession(state) !== 'race') state = runNextSession(state, { watch: false });
    const watching = runNextSession(state, { watch: true });
    const finished = playNextWeekend(watching);
    expect(finished.results[0]?.race).toEqual(watching.weekend?.race);
    expect(finished.nextRound).toBe(1);
  });

  it('skips practice but nothing that sets a grid', () => {
    let state = skipNextSession(game(2014));
    expect(state.weekend?.done).toEqual(['fp1']);
    expect(state.weekend?.practice).toHaveLength(0);
    state = runNextSession(skipNextSession(state), { watch: false });
    expect(state.weekend?.practice.map((p) => p.number)).toEqual([3]);
    expect(nextSession(state)).toBe('qualifying');
    expect(() => skipNextSession(state)).toThrow(/Only practice/);
    const done = playNextWeekend(state);
    expect(done.results[0]?.practice.map((p) => p.number)).toEqual([3]);
  });

  it('starts a driver swapped in after qualifying from the back of the grid', () => {
    let state = game(2014);
    while (nextSession(state) !== 'race') state = runNextSession(state, { watch: false });
    const reserve = Object.values(state.drivers).find((d) => d.status === 'free');
    const out = currentEntrants(state)[0];
    if (!reserve || !out) throw new Error('Test setup needs a free driver');
    const swapped = structuredClone(state);
    placeDriver(swapped, reserve.id, out.team.id, out.driver.id, 0);
    const done = runNextSession(swapped, { watch: false });
    const race = done.results[0]?.race;
    const entry = race?.entries.find((e) => e.driverId === reserve.id);
    expect(entry?.grid).toBe(race?.entries.length);
    expect(race?.entries.some((e) => e.driverId === out.driver.id)).toBe(false);
  });
});
