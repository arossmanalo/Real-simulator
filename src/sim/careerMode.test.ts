import { describe, expect, it } from 'vitest';
import { SKILL_KEYS } from './aging';
import { acceptCareerOffer, careerStartingTeams, rookieSpec, setTrainingFocus, TALENT_POTENTIAL } from './careerMode';
import { activeContracts } from './entrants';
import { startNextSeason } from './offseason';
import { overall } from './ratings';
import { playRestOfSeason } from './season';
import { createNewGame } from './newGame';
import { startGame } from './startGame';
import type { GameState } from './types';

const options = { startYear: 2026, seedText: 'career', name: 'C', id: 'c', createdAt: '' };

function careerGame(startTeamId: string | null, talent: 'prodigy' | 'strong' | 'solid' = 'strong'): GameState {
  return startGame(options, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 19, talent, startTeamId },
  });
}

describe('career mode', () => {
  it('builds a rookie below their ceiling with room to grow', () => {
    const spec = rookieSpec({ firstName: 'A', lastName: 'B', nationality: 'PHI', age: 18, talent: 'prodigy', startTeamId: null });
    expect(spec.hidden.potential).toBe(TALENT_POTENTIAL.prodigy);
    expect(spec.stats.pace).toBeLessThan(TALENT_POTENTIAL.prodigy - 5);
    expect(spec.stats.pace).toBeGreaterThan(60);
  });

  it('starts the player in a race seat at one of the slowest teams', () => {
    const teamId = careerStartingTeams(createNewGame(options))[0]?.id ?? null;
    if (!teamId) throw new Error('No starting team');
    const state = careerGame(teamId);
    expect(state.mode).toBe('career');
    const id = state.career?.driverId;
    const seat = activeContracts(state, 'race').find((c) => c.driverId === id);
    expect(seat?.teamId).toBe(teamId);
  });

  it('refuses a front-running team for a newcomer', () => {
    expect(() => careerGame('mclaren')).toThrow();
  });

  it('trains the chosen skill harder over the winter', () => {
    const plain = careerGame(null);
    const trained = structuredClone(plain);
    setTrainingFocus(trained, 'wet');
    const id = plain.career?.driverId ?? '';
    const a = startNextSeason(playRestOfSeason(plain)).drivers[id];
    const b = startNextSeason(playRestOfSeason(trained)).drivers[id];
    if (!a || !b) throw new Error('Driver missing');
    expect(b.stats.wet).toBeGreaterThan(a.stats.wet);
  });

  it('never retires or prunes the player driver', () => {
    let state = careerGame(null, 'solid');
    for (let i = 0; i < 4; i++) state = startNextSeason(playRestOfSeason(state));
    const driver = state.drivers[state.career?.driverId ?? ''];
    expect(driver?.status).not.toBe('retired');
  }, 20_000);

  it('offers seats after the season to a strong driver and signs the one accepted', () => {
    const state = structuredClone(careerGame(null, 'prodigy'));
    const id = state.career?.driverId ?? '';
    const driver = state.drivers[id];
    if (!driver) throw new Error('Driver missing');
    for (const key of SKILL_KEYS) driver.stats[key] = 92;
    const done = structuredClone(playRestOfSeason(state));
    expect(overall(driver)).toBeGreaterThan(85);
    const offers = done.career?.offers ?? [];
    expect(offers.length).toBeGreaterThan(0);
    const index = offers.findIndex((o) => o.role === 'race');
    acceptCareerOffer(done, index >= 0 ? index : 0);
    const next = startNextSeason(done);
    const chosen = offers[index >= 0 ? index : 0];
    const contract = next.contracts.find((c) => c.driverId === id && c.startYear <= 2027 && c.endYear >= 2027);
    expect(contract?.teamId).toBe(chosen?.teamId);
  });
});
