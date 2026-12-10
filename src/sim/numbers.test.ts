import { describe, expect, it } from 'vitest';
import { SEASONS } from '../data/seasons';
import { activeContracts } from './entrants';
import { createNewGame } from './newGame';
import {
  canChooseNumberOne,
  careerNumberProblem,
  raceNumber,
  raceNumbers,
  setCareerNumber,
  setRunsNumberOne,
} from './numbers';
import { startNextSeason } from './offseason';
import { playNextWeekend, playRestOfSeason } from './season';
import { startGame } from './startGame';
import type { GameState } from './types';

const base = { seedText: 'numbers', name: 'N', id: 'n', createdAt: '' };

function careerGame(number?: number): GameState {
  return startGame({ ...base, startYear: 2026 }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 19, talent: 'strong', startTeamId: 'cadillac', number },
  });
}

describe('race numbers', () => {
  it.each(Object.keys(SEASONS).map(Number))('gives every seat holder in %i a unique, legal number', (year) => {
    const state = createNewGame({ ...base, startYear: year });
    const numbers = raceNumbers(state);
    expect(numbers.size).toBe(new Set(activeContracts(state).map((c) => c.driverId)).size);
    const values = [...numbers.values()];
    expect(new Set(values).size).toBe(values.length);
    for (const [id, n] of numbers) {
      if (n === 1) expect(id).toBe(state.numberOne);
      else expect(n === 17 && id !== 'bianchi').toBe(false);
    }
  });

  it('uses the real numbers and the real number 1', () => {
    const y2026 = createNewGame({ ...base, startYear: 2026 });
    expect(raceNumber(y2026, 'hamilton')).toBe(44);
    expect(raceNumber(y2026, 'verstappen')).toBe(3);
    expect(raceNumber(y2026, 'norris')).toBe(1);
    expect(y2026.drivers.norris?.number).toBe(4);
    expect(raceNumber(createNewGame({ ...base, startYear: 2014 }), 'vettel')).toBe(1);
    expect(raceNumber(createNewGame({ ...base, startYear: 2016 }), 'hamilton')).toBe(44);
  });

  it('offers number 1 to the new champion each winter, and Hamilton keeps 44', () => {
    for (const startYear of [2018, 2022]) {
      const state = startNextSeason(playRestOfSeason(createNewGame({ ...base, startYear })));
      const winner = state.history.at(-1)?.driverStandings[0]?.id;
      if (winner === 'hamilton') expect(state.numberOne).toBeNull();
      else if (state.numberOne !== null) expect(state.numberOne).toBe(winner);
    }
  }, 30_000);
});

describe('career numbers', () => {
  it('lets the player pick a free number when they start', () => {
    const state = careerGame(42);
    const id = state.career?.driverId ?? '';
    expect(raceNumber(state, id)).toBe(42);
  });

  it('refuses a number another driver races with, and number 17', () => {
    expect(() => careerGame(44)).toThrow(/belongs to another driver/);
    expect(() => careerGame(17)).toThrow();
  });

  it('never takes a grid driver’s number when the player does not choose', () => {
    const state = careerGame();
    const id = state.career?.driverId ?? '';
    const own = raceNumber(state, id);
    expect(raceNumber(state, 'hamilton')).toBe(44);
    expect(own).not.toBe(44);
  });

  it('can be changed before round 1 and is fixed after', () => {
    const state = careerGame(42);
    expect(careerNumberProblem(state, 63)).toMatch(/another driver/);
    setCareerNumber(state, 50);
    expect(raceNumber(state, state.career?.driverId ?? '')).toBe(50);
    const played = playNextWeekend(state);
    expect(careerNumberProblem(played, 51)).toMatch(/fixed/);
  });

  it('lets only the reigning champion choose number 1, before round 1', () => {
    const state = careerGame(42);
    expect(canChooseNumberOne(state)).toBe(false);
    const id = state.career?.driverId ?? '';
    state.history.push({
      year: state.year - 1,
      driverStandings: [{ id, points: 400, wins: 15, podiums: 20, poles: 12, finishCounts: [15], teamId: 'cadillac' }],
      constructorStandings: [],
      winners: [],
      teamNames: {},
    });
    state.numberOne = id;
    expect(canChooseNumberOne(state)).toBe(true);
    expect(raceNumber(state, id)).toBe(1);
    setRunsNumberOne(state, false);
    expect(raceNumber(state, id)).toBe(42);
  });
});
