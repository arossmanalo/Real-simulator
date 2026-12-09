import { describe, expect, it } from 'vitest';
import { maxPointsFromRound, seasonClinch } from './clinch';
import { createNewGame } from './newGame';
import { rulesForYear } from './rules';
import { playRestOfSeason } from './season';
import { constructorStandings, driverStandings } from './standings';
import type { CalendarRound, GameState, RaceEntry, RaceRecord, WeekendResult } from './types';

const plain: CalendarRound = { round: 1, trackId: 'monza', name: 'Test GP', sprint: false };
const sprintRound: CalendarRound = { ...plain, sprint: true };

function game(year: number, seed: string): GameState {
  return createNewGame({ startYear: year, seedText: seed, name: 'C', id: 'c', createdAt: '' });
}

describe('points still available', () => {
  it('counts the fastest-lap point, sprints and the 2014 double finale', () => {
    expect(maxPointsFromRound(plain, rulesForYear(2014), false, 'drivers', false)).toBe(25);
    expect(maxPointsFromRound(plain, rulesForYear(2014), true, 'drivers', false)).toBe(50);
    expect(maxPointsFromRound(plain, rulesForYear(2014), true, 'constructors', false)).toBe(86);
    expect(maxPointsFromRound(plain, rulesForYear(2019), false, 'drivers', false)).toBe(26);
    expect(maxPointsFromRound(sprintRound, rulesForYear(2021), false, 'drivers', false)).toBe(29);
    expect(maxPointsFromRound(sprintRound, rulesForYear(2024), false, 'constructors', false)).toBe(59);
    expect(maxPointsFromRound(sprintRound, rulesForYear(2026), false, 'drivers', true)).toBe(25);
  });
});

describe('title clinch', () => {
  it('is open before any racing', () => {
    expect(seasonClinch(game(2026, 'a'), 'drivers')).toBeNull();
  });

  it('names the eventual champion, at the first round they became uncatchable', () => {
    let early = 0;
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const start = game(2026, seed);
      const done = playRestOfSeason(start);
      for (const championship of ['drivers', 'constructors'] as const) {
        const clinch = seasonClinch(done, championship);
        const standings = championship === 'drivers' ? driverStandings(done.results) : constructorStandings(done.results);
        const [first, second] = standings;
        if (!first || !second) throw new Error('No standings');
        if (first.points === second.points) continue;
        expect(clinch?.id).toBe(first.id);
        if (!clinch) continue;
        if (clinch.racesLeft > 0) early++;
        // Before that round started, it was still open.
        const roundIndex = done.calendar.findIndex((r) => r.round === clinch.round);
        const before = { ...done, results: done.results.slice(0, roundIndex) };
        const earlier = seasonClinch(before, championship);
        expect(earlier).toBeNull();
      }
    }
    expect(early).toBeGreaterThan(0);
  });

  it('can settle a title on a sprint before the Grand Prix of a weekend in progress', () => {
    const state = game(2026, 'a');
    state.calendar = [plain, { ...sprintRound, round: 2, trackId: 'spa' }];
    state.nextRound = 1;
    state.results = [weekendResult(1, record('race', { alpha: 25, beta: 0 }))];
    // After round 1: 25 points clear, but a sprint (8) and a race (25) remain.
    expect(seasonClinch(state, 'drivers')).toBeNull();

    const form = { setup: {}, driver: {} };
    const sessions = { practice: [], sprintQualifying: null, qualifying: null, race: null };
    state.weekend = { round: 2, form, ...sessions, sprint: record('sprint', { alpha: 8, beta: 0 }), done: [], watching: null };
    // The sprint has run but is still being watched: it does not count yet.
    expect(seasonClinch(state, 'drivers')).toBeNull();

    state.weekend.done = ['fp1', 'sprintQualifying', 'sprint'];
    expect(seasonClinch(state, 'drivers')).toEqual({ id: 'alpha', round: 2, afterSprint: true, racesLeft: 1 });
  });
});

function record(kind: RaceRecord['kind'], points: Record<string, number>): RaceRecord {
  const entries: RaceEntry[] = Object.entries(points).map(([driverId, p], i) => ({
    driverId,
    teamId: `team_${driverId}`,
    grid: i + 1,
    position: i + 1,
    status: 'finished',
    lapsCompleted: 10,
    totalTime: 1000 + i,
    points: p,
    bestLap: null,
    fastestLap: false,
    pitStops: 0,
    retirementReason: null,
  }));
  return { kind, laps: 10, weather: 'dry', entries, events: [], lapChart: [] };
}

function weekendResult(round: number, race: RaceRecord): WeekendResult {
  return {
    round,
    trackId: 'monza',
    practice: [],
    sprintQualifying: null,
    sprint: null,
    qualifying: { kind: 'qualifying', weather: 'dry', entries: [] },
    race,
  };
}
