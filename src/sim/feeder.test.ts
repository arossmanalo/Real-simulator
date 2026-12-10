import { describe, expect, it } from 'vitest';
import { SKILL_KEYS } from './aging';
import { updateNextSeasonOffers } from './careerMode';
import { canRaceInF1, enterFeederSeries, feederRoundCount, superlicencePoints, SUPERLICENCE_REQUIRED } from './feeder';
import { startNextSeason } from './offseason';
import { Rng } from './rng';
import { playRestOfSeason } from './season';
import { startGame } from './startGame';
import type { CareerState, GameState } from './types';

function junior(talent: 'prodigy' | 'strong' | 'solid', seedText = 'ladder', age = 17): GameState {
  return startGame({ startYear: 2026, seedText, name: 'L', id: 'l', createdAt: '' }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Junior', nationality: 'PHI', age, talent, startTeamId: null },
  });
}

function careerOf(state: GameState): CareerState {
  if (!state.career) throw new Error('No career');
  return state.career;
}

describe('junior ladder', () => {
  it('puts a junior into F3 with a full field, and a driver with a race seat into no series', () => {
    const state = junior('solid');
    const feeder = careerOf(state).feeder;
    expect(feeder?.series).toBe('f3');
    expect(feeder?.entrants).toHaveLength(30);
    expect(feeder?.entrants.some((e) => e.id === careerOf(state).driverId)).toBe(true);
    const racer = startGame({ startYear: 2026, seedText: 'ladder', name: 'L', id: 'l', createdAt: '' }, {
      mode: 'career',
      career: { firstName: 'Test', lastName: 'Racer', nationality: 'PHI', age: 19, talent: 'solid', startTeamId: 'haas' },
    });
    expect(careerOf(racer).feeder).toBeNull();
  });

  it('sends a highly rated junior straight to F2', () => {
    expect(careerOf(junior('prodigy', 'ladder', 19)).feeder?.series).toBe('f2');
  });

  it('races a feeder round on about two F1 weekends in three and files the final standing in the winter', () => {
    const done = structuredClone(playRestOfSeason(junior('solid')));
    const feeder = careerOf(done).feeder;
    expect(feeder?.results).toHaveLength(feederRoundCount(done.calendar.length));
    expect(feederRoundCount(done.calendar.length)).toBeLessThan(done.calendar.length);
    const totalPoints = feeder?.entrants.reduce((t, e) => t + e.points, 0) ?? 0;
    expect(totalPoints).toBeGreaterThan(0);
    careerOf(done).offers = [];
    const next = startNextSeason(done);
    const record = careerOf(next).feederHistory?.[0];
    expect(record?.year).toBe(done.year);
    expect(record?.position).toBeGreaterThan(0);
    expect(careerOf(next).feeder?.year).toBe(next.year);
  }, 30_000);

  it('steps up to F2 after a top-five F3 season', () => {
    const state = structuredClone(junior('solid', 'ladder', 18));
    const career = careerOf(state);
    career.feederHistory = [{ series: 'f3', year: 2025, position: 3, points: 150 }];
    enterFeederSeries(state, new Rng(2));
    expect(career.feeder?.series).toBe('f2');
    career.feederHistory = [{ series: 'f3', year: 2025, position: 9, points: 40 }];
    enterFeederSeries(state, new Rng(2));
    expect(career.feeder?.series).toBe('f3');
  });

  it('needs superlicence points for an F1 race seat, counting the season under way only for next season', () => {
    const state = structuredClone(junior('solid'));
    const career = careerOf(state);
    expect(canRaceInF1(state, true)).toBe(false);
    career.feederHistory = [{ series: 'f2', year: 2025, position: 2, points: 200 }];
    expect(superlicencePoints(state, career, false)).toBe(SUPERLICENCE_REQUIRED);
    expect(canRaceInF1(state, false)).toBe(true);
    career.feederHistory = [{ series: 'f2', year: 2022, position: 1, points: 250 }];
    expect(canRaceInF1(state, false)).toBe(false);

    career.feederHistory = [];
    const feeder = career.feeder;
    if (!feeder) throw new Error('No feeder season');
    for (const e of feeder.entrants) e.points = e.id === career.driverId ? 300 : 10;
    expect(canRaceInF1(state, true)).toBe(false);
    feeder.series = 'f2';
    expect(canRaceInF1(state, true)).toBe(true);
    expect(canRaceInF1(state, false)).toBe(false);
  });

  it('keeps race-seat offers from a strong junior who lacks the superlicence', () => {
    const offersWith = (champion: boolean) => {
      const done = structuredClone(playRestOfSeason(junior('prodigy', 'gate')));
      const career = careerOf(done);
      const driver = done.drivers[career.driverId];
      if (!driver) throw new Error('Driver missing');
      for (const key of SKILL_KEYS) driver.stats[key] = 92;
      const feeder = career.feeder;
      if (!feeder) throw new Error('No feeder season');
      feeder.series = 'f2';
      for (const e of feeder.entrants) e.points = e.id === career.driverId ? (champion ? 400 : 0) : 100;
      career.offers = [];
      updateNextSeasonOffers(done, new Rng(1));
      return career.offers.filter((o) => o.role === 'race').length;
    };
    expect(offersWith(false)).toBe(0);
    expect(offersWith(true)).toBeGreaterThan(0);
  }, 30_000);
});
