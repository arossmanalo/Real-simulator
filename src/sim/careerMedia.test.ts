import { describe, expect, it } from 'vitest';
import {
  answerPress,
  fadeReputation,
  NEUTRAL_REPUTATION,
  PRESS,
  pressQuestionText,
  reputationOf,
  reputationPay,
  reputationValue,
  updateCareerMedia,
} from './careerMedia';
import { currentTeammateId } from './careerTeam';
import { runNextSession } from './season';
import { startGame } from './startGame';
import type { CareerState, GameState, WeekendResult } from './types';

function careerGame(): GameState {
  return startGame({ startYear: 2026, seedText: 'press', name: 'P', id: 'p', createdAt: '' }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 22, talent: 'strong', startTeamId: 'haas' },
  });
}

function careerOf(state: GameState): CareerState {
  if (!state.career) throw new Error('No career');
  return state.career;
}

/** Plays the first weekend, then rewrites the player's result to the finish wanted. */
function firstWeekend(position: number, retirementReason: string | null = null): { state: GameState; result: WeekendResult } {
  let state = careerGame();
  while (state.results.length === 0) state = runNextSession(state, { watch: false });
  const result = state.results[0];
  if (!result) throw new Error('No result');
  const id = careerOf(state).driverId;
  const own = result.race.entries.find((e) => e.driverId === id);
  const other = result.race.entries.find((e) => e.position === position && e.driverId !== id);
  if (!own) throw new Error('No entry');
  if (other) other.position = own.position;
  own.position = position;
  own.status = retirementReason ? 'dnf' : 'finished';
  own.retirementReason = retirementReason;
  own.points = position <= 10 && !retirementReason ? 1 : 0;
  // The weekend already ran its own media step; start from a clean slate.
  careerOf(state).reputation = NEUTRAL_REPUTATION;
  careerOf(state).press = null;
  return { state, result };
}

describe('reputation', () => {
  it('starts a newcomer at neutral, where it changes nothing', () => {
    const state = careerGame();
    expect(reputationOf(state, careerOf(state))).toBe(NEUTRAL_REPUTATION);
    expect(reputationPay(NEUTRAL_REPUTATION)).toBe(1);
    expect(reputationValue(NEUTRAL_REPUTATION)).toBe(0);
  });

  it('rises with a win and falls with a crash', () => {
    const win = firstWeekend(1);
    updateCareerMedia(win.state, win.result);
    expect(careerOf(win.state).reputation).toBeGreaterThan(NEUTRAL_REPUTATION);

    const crash = firstWeekend(20, 'Accident');
    updateCareerMedia(crash.state, crash.result);
    expect(careerOf(crash.state).reputation).toBeLessThan(NEUTRAL_REPUTATION);
  });

  it('makes a famous driver cost more and count for more', () => {
    expect(reputationPay(90)).toBeGreaterThan(reputationPay(50));
    expect(reputationValue(90)).toBeGreaterThan(reputationValue(50));
    expect(reputationPay(10)).toBeLessThan(1);
  });

  it('drifts back towards neutral over the winter', () => {
    const state = careerGame();
    careerOf(state).reputation = 80;
    fadeReputation(state);
    expect(careerOf(state).reputation).toBe(70);
  });

  it('works out a starting value for a save from before reputation was kept', () => {
    const state = careerGame();
    const driver = state.drivers[careerOf(state).driverId];
    if (!driver) throw new Error('No driver');
    driver.career.push({ year: 2025, teamId: 'haas', starts: 20, wins: 2, podiums: 5, poles: 1, points: 150, championshipPosition: 1 });
    expect(reputationOf(state, careerOf(state))).toBe(NEUTRAL_REPUTATION + 6 + 5 + 10 + 2);
  });
});

describe('the press', () => {
  it('asks about a win, and the answer moves confidence and reputation', () => {
    const { state, result } = firstWeekend(1);
    updateCareerMedia(state, result);
    const press = careerOf(state).press;
    expect(press?.topic).toBe('win');
    if (!press) throw new Error('No question');
    expect(pressQuestionText(state, press)).toContain('A win for');

    const confidence = careerOf(state).confidence ?? 0;
    const reputation = careerOf(state).reputation ?? 0;
    answerPress(state, 0);
    expect(careerOf(state).confidence).toBe(confidence + (PRESS.win.answers[0]?.confidence ?? 0));
    expect(careerOf(state).reputation).toBe(reputation + (PRESS.win.answers[0]?.reputation ?? 0));
    expect(careerOf(state).press).toBeNull();
    expect(state.news.at(-1)?.text).toContain('to the press');
  });

  it('asks about ignored team orders before anything else', () => {
    const { state, result } = firstWeekend(1);
    const mate = currentTeammateId(state);
    if (!mate) throw new Error('No teammate');
    result.race.events.push({ lap: 30, kind: 'teamOrderIgnored', text: '', driverIds: [careerOf(state).driverId, mate] });
    updateCareerMedia(state, result);
    expect(careerOf(state).press?.topic).toBe('orders');
  });

  it('says nothing about a quiet race, and lets an old question lapse', () => {
    const { state, result } = firstWeekend(15);
    updateCareerMedia(state, result);
    expect(careerOf(state).press ?? null).toBeNull();

    careerOf(state).press = { year: state.year, round: result.round - 2, topic: 'podium' };
    updateCareerMedia(state, result);
    expect(careerOf(state).press).toBeNull();
  });

  it('makes every answer that gains something cost something else', () => {
    for (const script of Object.values(PRESS)) {
      for (const answer of script.answers) {
        const effects = [answer.confidence ?? 0, answer.reputation ?? 0, answer.bond ?? 0];
        if (effects.some((v) => v > 0)) expect(effects.some((v) => v < 0)).toBe(true);
      }
    }
  });

  it('asks about a streak behind the teammate once, not every race it lasts', () => {
    let state = careerGame();
    const id = careerOf(state).driverId;
    while (state.results.length < 5) state = runNextSession(state, { watch: false });
    const mate = currentTeammateId(state);
    if (!mate) throw new Error('No teammate');
    for (const w of state.results) {
      const own = w.race.entries.find((e) => e.driverId === id);
      const other = w.race.entries.find((e) => e.driverId === mate);
      if (!own || !other) throw new Error('Missing entries');
      [other.position, own.position] = [15, 16];
      w.race.events = [];
    }
    const asked = (count: number) => {
      const draft = structuredClone(state);
      draft.results = draft.results.slice(0, count);
      careerOf(draft).press = null;
      const latest = draft.results.at(-1);
      if (!latest) throw new Error('No result');
      updateCareerMedia(draft, latest);
      return careerOf(draft).press?.topic ?? null;
    };
    expect(asked(2)).toBeNull();
    expect(asked(3)).toBe('beaten');
    expect(asked(4)).toBeNull();
    expect(asked(5)).toBeNull();
  });

  it('refuses an answer when no question waits', () => {
    const state = careerGame();
    expect(() => answerPress(state, 0)).toThrow(/no press question/);
  });
});
