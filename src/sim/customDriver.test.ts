import { describe, expect, it } from 'vitest';
import { addCustomDriver, customDriverProblems, isCustomDriver, type CustomDriverSpec } from './customDriver';
import { activeContracts, currentEntrants } from './entrants';
import { createNewGame } from './newGame';
import { startNextSeason } from './offseason';
import { ageInSeason } from './ratings';
import { Rng } from './rng';
import { playRestOfSeason } from './season';

const spec: CustomDriverSpec = {
  firstName: 'Ana',
  lastName: 'Reyes',
  nationality: 'phi',
  age: 17,
  stats: { pace: 80, qualifying: 79, racecraft: 74, defending: 72, consistency: 70, tyreManagement: 71, wet: 76, starts: 75, experience: 20 },
  hidden: { potential: 96, peakAge: 27, declineRate: 1.2, aggression: 55 },
};

const game = () => createNewGame({ startYear: 2026, seedText: 'custom', name: 'C', id: 'c', createdAt: '' });

describe('custom drivers', () => {
  it('creates a junior with the chosen stats, age and hidden potential', () => {
    const state = game();
    const driver = addCustomDriver(state, spec, { kind: 'junior' }, new Rng(1));
    expect(isCustomDriver(driver)).toBe(true);
    expect(driver.status).toBe('junior');
    expect(driver.nationality).toBe('PHI');
    expect(ageInSeason(driver, 2026)).toBe(17);
    expect(driver.hidden.potential).toBe(96);
    expect(driver.stats.pace).toBe(80);
    expect(state.drivers[driver.id]).toBe(driver);
  });

  it('puts a driver straight into a race seat and frees the one they replace', () => {
    const state = game();
    const seat = activeContracts(state, 'race').find((c) => c.teamId === 'williams');
    if (!seat) throw new Error('Williams has no race seat');
    const driver = addCustomDriver(state, { ...spec, age: 20 }, { kind: 'race', teamId: 'williams', replacedDriverId: seat.driverId, extraYears: 1 }, new Rng(1));
    const williams = currentEntrants(state).filter((e) => e.team.id === 'williams').map((e) => e.driver.id);
    expect(williams).toContain(driver.id);
    expect(williams).not.toContain(seat.driverId);
    expect(williams).toHaveLength(2);
    expect(state.drivers[seat.driverId]?.status).toBe('free');
  });

  it('signs a reserve with a team', () => {
    const state = game();
    const driver = addCustomDriver(state, spec, { kind: 'reserve', teamId: 'ferrari', extraYears: 0 }, new Rng(1));
    expect(activeContracts(state, 'reserve').some((c) => c.driverId === driver.id && c.teamId === 'ferrari')).toBe(true);
    expect(driver.status).toBe('reserve');
  });

  it('gives two drivers with the same name different ids', () => {
    const state = game();
    const a = addCustomDriver(state, spec, { kind: 'free' }, new Rng(1));
    const b = addCustomDriver(state, spec, { kind: 'free' }, new Rng(2));
    expect(a.id).not.toBe(b.id);
  });

  it('rejects a spec with missing names or an impossible age', () => {
    expect(customDriverProblems({ ...spec, firstName: ' ', age: 9 })).toHaveLength(2);
    expect(() => addCustomDriver(game(), { ...spec, nationality: 'Philippines' }, { kind: 'free' }, new Rng(1))).toThrow(/list of countries/);
    expect(customDriverProblems({ ...spec, nationality: 'XYZ' })).toEqual(['Choose a nationality from the list of countries.']);
    expect(customDriverProblems({ ...spec, nationality: '' })).toEqual(['Choose a nationality.']);
  });

  it('keeps a custom junior in the world through a winter', () => {
    const state = game();
    const driver = addCustomDriver(state, spec, { kind: 'junior' }, new Rng(1));
    const next = startNextSeason(playRestOfSeason(state));
    expect(next.drivers[driver.id]?.status).not.toBe('retired');
  });
});
