import { describe, expect, it } from 'vitest';
import { getTrack } from '../../data/tracks';
import { currentEntrants } from '../entrants';
import { createNewGame } from '../newGame';
import { Rng } from '../rng';
import { rulesForYear } from '../rules';
import type { CalendarRound, GameState } from '../types';
import { runWeekend } from './weekend';

function game(year: number): GameState {
  return createNewGame({ startYear: year, seedText: 'test', name: 'Test', id: 't', createdAt: '2026-01-01' });
}

function weekend(
  state: GameState,
  round: CalendarRound,
  seed: number,
  isFinalRound = false,
  weatherOverride: 'wet' | null = null,
) {
  return runWeekend({
    round,
    track: getTrack(round.trackId),
    entrants: currentEntrants(state),
    rules: rulesForYear(state.year),
    isFinalRound,
    weatherOverride,
    rng: new Rng(seed),
  });
}

function firstRound(state: GameState, predicate: (r: CalendarRound) => boolean): CalendarRound {
  const round = state.calendar.find(predicate);
  if (!round) throw new Error('No matching round');
  return round;
}

describe('race weekend', () => {
  const state2014 = game(2014);
  const opener = firstRound(state2014, () => true);

  it('replays identically from the same seed', () => {
    const a = weekend(state2014, opener, 11);
    const b = weekend(state2014, opener, 11);
    expect(a.race.entries.map((e) => e.driverId)).toEqual(b.race.entries.map((e) => e.driverId));
  });

  it('changes worn intermediates in a race that stays wet', () => {
    const result = weekend(state2014, opener, 5, false, 'wet');
    const finishers = result.race.entries.filter((e) => e.lapsCompleted === result.race.laps);
    const pitted = finishers.filter((e) => e.pitStops > 0);
    expect(pitted.length).toBeGreaterThan(finishers.length / 2);
  });

  it('runs knockout qualifying with ten cars in Q3', () => {
    const { qualifying } = weekend(state2014, opener, 1);
    expect(qualifying.entries).toHaveLength(22);
    expect(qualifying.entries.filter((e) => e.q3 !== null)).toHaveLength(10);
    expect(qualifying.entries.filter((e) => e.q2 !== null)).toHaveLength(16);
    expect(qualifying.entries.map((e) => e.position)).toEqual(Array.from({ length: 22 }, (_, i) => i + 1));
  });

  it('classifies every car once, finishers first and in time order', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { race } = weekend(state2014, opener, seed);
      const ids = race.entries.map((e) => e.driverId);
      expect(new Set(ids).size).toBe(22);
      const finishers = race.entries.filter((e) => e.status === 'finished');
      const firstDnf = race.entries.findIndex((e) => e.status === 'dnf');
      if (firstDnf !== -1) expect(firstDnf).toBe(finishers.length);
      for (let i = 1; i < finishers.length; i++) {
        expect(finishers[i]?.totalTime).toBeGreaterThanOrEqual(finishers[i - 1]?.totalTime ?? 0);
      }
      expect(race.lapChart).toHaveLength(race.laps);
    }
  });

  it('awards 101 points when ten cars are classified and no bonus applies', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { race } = weekend(state2014, opener, seed);
      const classified = race.entries.filter((e) => e.lapsCompleted >= Math.ceil(race.laps * 0.9));
      if (classified.length < 10) continue;
      expect(race.entries.reduce((s, e) => s + e.points, 0)).toBe(101);
    }
  });

  it('doubles points at the 2014 finale', () => {
    const finale = state2014.calendar[state2014.calendar.length - 1];
    if (!finale) throw new Error('No finale');
    const { race } = weekend(state2014, finale, 3, true);
    expect(race.entries[0]?.points).toBe(50);
  });

  it('has no sprints in 2014', () => {
    const result = weekend(state2014, opener, 2);
    expect(result.sprint).toBeNull();
    expect(result.sprintQualifying).toBeNull();
  });

  it('sets the Grand Prix grid from the sprint result in 2021', () => {
    const state = game(2021);
    const sprintRound = firstRound(state, (r) => r.sprint);
    const result = weekend(state, sprintRound, 6);
    expect(result.sprintQualifying).toBeNull();
    expect(result.sprint?.entries[0]?.points).toBe(3);
    const sprintOrder = result.sprint?.entries.map((e) => e.driverId);
    const raceGrid = [...result.race.entries].sort((a, b) => a.grid - b.grid).map((e) => e.driverId);
    expect(raceGrid).toEqual(sprintOrder);
  });

  it('runs a shootout and a scoring sprint on a 2026 sprint weekend', () => {
    const state = game(2026);
    const sprintRound = firstRound(state, (r) => r.sprint);
    const result = weekend(state, sprintRound, 4);
    expect(result.sprintQualifying?.entries).toHaveLength(22);
    expect(result.sprint?.laps).toBe(Math.round(getTrack(sprintRound.trackId).laps / 3));
    expect(result.sprint?.entries[0]?.points).toBe(8);
    expect(result.race.entries).toHaveLength(22);
  });
});
