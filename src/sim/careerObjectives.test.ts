import { describe, expect, it } from 'vitest';
import { SKILL_KEYS } from './aging';
import {
  DROP_CONFIDENCE,
  EXTENSION_CONFIDENCE,
  objectiveProgress,
  objectivesFor,
  ownTeamOffer,
  RELEASE_CONFIDENCE,
  setCareerTargets,
} from './careerObjectives';
import { activeContracts } from './entrants';
import { playNextWeekend, playRestOfSeason } from './season';
import { driverStandings } from './standings';
import { startGame } from './startGame';
import type { CareerState, GameState } from './types';

function careerAt(teamId: string, seedText = 'objectives', skillShift = 0): GameState {
  const state = startGame({ startYear: 2026, seedText, name: 'O', id: 'o', createdAt: '' }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 20, talent: 'strong', startTeamId: teamId },
  });
  const driver = state.drivers[state.career?.driverId ?? ''];
  if (!driver) throw new Error('Driver missing');
  for (const key of SKILL_KEYS) driver.stats[key] += skillShift;
  setCareerTargets(state);
  return state;
}

function careerOf(state: GameState): CareerState {
  if (!state.career) throw new Error('No career');
  return state.career;
}

function seatOf(state: GameState) {
  const seat = activeContracts(state, 'race').find((c) => c.driverId === careerOf(state).driverId);
  if (!seat) throw new Error('No seat');
  return seat;
}

describe('team objectives', () => {
  it('sets objectives for the current seat and expects less of a driver rated below their teammate', () => {
    const weak = careerAt('haas', 'objectives', -6);
    const strong = careerAt('haas', 'objectives', 10);
    const weakTargets = careerOf(weak).targets;
    const strongTargets = careerOf(strong).targets;
    expect(weakTargets?.teamId).toBe('haas');
    expect(careerOf(weak).confidence).toBe(60);
    const target = (state: GameState, kind: string) => careerOf(state).targets?.objectives.find((o) => o.kind === kind)?.target ?? 0;
    expect(target(strong, 'teammate')).toBeGreaterThan(target(weak, 'teammate'));
    expect(target(strong, 'points')).toBeGreaterThan(target(weak, 'points'));
    expect(strongTargets?.objectives).toHaveLength(3);
  });

  it('asks a number-one driver to beat their teammate most of the time', () => {
    const state = careerAt('haas', 'objectives', -6);
    const seat = seatOf(state);
    const driver = state.drivers[seat.driverId];
    if (!driver) throw new Error('Driver missing');
    const plain = objectivesFor(state, driver, seat, 8).find((o) => o.kind === 'teammate')?.target ?? 0;
    const numberOne = objectivesFor(state, driver, { ...seat, numberOne: true }, 8).find((o) => o.kind === 'teammate')?.target ?? 0;
    expect(plain).toBeLessThan(0.6);
    expect(numberOne).toBeGreaterThanOrEqual(0.6);
  });

  it('measures progress from the results', () => {
    const state = playRestOfSeason(careerAt('haas'));
    const career = careerOf(state);
    if (!career.targets) throw new Error('No targets');
    const progress = objectiveProgress(state, career.targets, career.driverId);
    const points = progress.find((p) => p.objective.kind === 'points');
    expect(points?.value).toBe(driverStandings(state.results).find((r) => r.id === career.driverId)?.points ?? 0);
    expect(points?.races).toBe(state.calendar.length);
    for (const p of progress) expect(['met', 'missed']).toContain(p.status);
  }, 30_000);

  it('drops a driver mid-season once the team has lost confidence', () => {
    let state = structuredClone(careerAt('haas', 'drop'));
    careerOf(state).confidence = 0;
    const id = careerOf(state).driverId;
    while (state.nextRound < state.calendar.length && activeContracts(state, 'race').some((c) => c.driverId === id)) {
      state = structuredClone(playNextWeekend(state));
      // Keep confidence at rock bottom whatever the results.
      careerOf(state).confidence = Math.min(careerOf(state).confidence ?? 0, DROP_CONFIDENCE - 10);
    }
    expect(activeContracts(state, 'race').some((c) => c.driverId === id)).toBe(false);
    expect(state.nextRound).toBeLessThan(state.calendar.length);
    expect(careerOf(state).declined).toContain('haas');
    expect(careerOf(state).targets).toBeNull();
  }, 30_000);

  it('ends a deal that runs on when the season review leaves confidence below the line', () => {
    const run = (confidence: number) => {
      let state = structuredClone(careerAt('haas', 'review'));
      const id = careerOf(state).driverId;
      seatOf(state).endYear = state.year + 1;
      while (state.nextRound < state.calendar.length - 1) state = playNextWeekend(state);
      state = structuredClone(state);
      careerOf(state).confidence = confidence;
      state = playNextWeekend(state);
      return state.contracts.some((c) => c.driverId === id && c.teamId === 'haas' && c.endYear >= state.year + 1);
    };
    expect(run(RELEASE_CONFIDENCE - 25)).toBe(false);
    expect(run(95)).toBe(true);
  }, 60_000);

  it('offers an extension when confidence is high and drops the renewal when it is low', () => {
    const state = structuredClone(careerAt('haas'));
    const career = careerOf(state);
    seatOf(state).endYear = state.year + 1;
    career.confidence = EXTENSION_CONFIDENCE;
    expect(ownTeamOffer(state, career, []).map((o) => o.teamId)).toEqual(['haas']);
    career.confidence = EXTENSION_CONFIDENCE - 1;
    expect(ownTeamOffer(state, career, [])).toEqual([]);
    career.confidence = 10;
    const renewal = { teamId: 'haas', role: 'race' as const, years: 1, salaryK: 1000 };
    expect(ownTeamOffer(state, career, [renewal])).toEqual([]);
  });
});
