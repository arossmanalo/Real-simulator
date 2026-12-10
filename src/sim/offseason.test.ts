import { describe, expect, it } from 'vitest';
import { ageDriver, learnFromRace } from './aging';
import { currentEntrants } from './entrants';
import { createNewGame } from './newGame';
import { applyRealTeamChanges, startNextSeason } from './offseason';
import { overall } from './ratings';
import { Rng } from './rng';
import { playRestOfSeason } from './season';
import { generateDriver } from './talent';
import type { GameState } from './types';

function game(year: number, seed = 'winter'): GameState {
  return createNewGame({ startYear: year, seedText: seed, name: 'W', id: 'w', createdAt: '' });
}

function checkGrid(state: GameState) {
  const entrants = currentEntrants(state);
  const activeTeams = Object.values(state.teams).filter((t) => t.active);
  expect(entrants).toHaveLength(activeTeams.length * 2);
  const ids = entrants.map((e) => e.driver.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const e of entrants) expect(e.driver.status).toBe('racing');
}

describe('multi-season play', () => {
  it('keeps two drivers per team and no double seats over several seasons', () => {
    let state = game(2026, 'long');
    for (let i = 0; i < 5; i++) {
      checkGrid(state);
      state = startNextSeason(playRestOfSeason(state));
    }
    checkGrid(state);
    expect(state.year).toBe(2031);
    expect(state.history).toHaveLength(5);
  }, 20_000);

  it('records careers and refuses to skip an unfinished season', () => {
    const start = game(2026);
    expect(() => startNextSeason(start)).toThrow(/Finish the current season/);
    const next = startNextSeason(playRestOfSeason(start));
    const verstappen = next.drivers.verstappen;
    expect(verstappen?.career).toHaveLength(1);
    expect(verstappen?.career[0]?.starts).toBe(23);
  });

  it('produces winter news: contracts or transfers, and new juniors', () => {
    const before = playRestOfSeason(game(2026));
    const after = startNextSeason(before);
    const winterNews = after.news.slice(before.news.length);
    expect(winterNews.some((n) => n.kind === 'contract' || n.kind === 'transfer' || n.kind === 'rookie')).toBe(true);
    expect(Object.keys(after.drivers).length).toBeGreaterThan(Object.keys(before.drivers).length);
  });
});

describe('real team changes', () => {
  it('renames teams, adds entrants and retires teams that left', () => {
    const state = game(2014);
    applyRealTeamChanges(state, 2026);
    expect(state.teams.aston_martin?.shortName).toBe('Aston Martin');
    expect(state.teams.aston_martin?.engineId).toBe('honda');
    expect(state.engines.honda).toBeDefined();
    expect(state.teams.cadillac?.active).toBe(true);
    expect(state.teams.caterham?.active).toBe(false);
    expect(state.contracts.filter((c) => c.teamId === 'caterham' && c.endYear >= 2026)).toEqual([]);
  });
});

describe('aging', () => {
  it('grows young drivers and slows old ones', () => {
    const state = game(2026);
    const young = state.drivers.lindblad;
    const old = state.drivers.alonso;
    if (!young || !old) throw new Error('Expected drivers missing');
    const youngBefore = overall(young);
    const oldPaceBefore = old.stats.pace;
    const rng = new Rng(1);
    for (let year = 2027; year <= 2029; year++) {
      ageDriver(young, year, 20, false, rng);
      ageDriver(old, year, 20, false, rng);
    }
    expect(overall(young)).toBeGreaterThan(youngBefore);
    expect(old.stats.pace).toBeLessThan(oldPaceBefore);
  });
});

describe('learning race by race', () => {
  function rookie(state: GameState) {
    const driver = structuredClone(state.drivers.lindblad);
    if (!driver) throw new Error('Expected driver missing');
    return driver;
  }

  it('lifts a raw rookie over a season of races, the most early in a career', () => {
    const state = game(2026);
    const raw = rookie(state);
    raw.stats.experience = 25;
    const seasoned = rookie(state);
    seasoned.stats.experience = 65;
    const rawBefore = overall(raw);
    const seasonedBefore = overall(seasoned);
    const rng = new Rng(3);
    for (let race = 0; race < 23; race++) {
      learnFromRace(raw, 2026, rng);
      learnFromRace(seasoned, 2026, rng);
    }
    expect(overall(raw) - rawBefore).toBeGreaterThanOrEqual(1);
    expect(overall(raw) - rawBefore).toBeGreaterThan(overall(seasoned) - seasonedBefore);
  });

  it('teaches nothing to a driver past their peak age or already at their potential', () => {
    const state = game(2026);
    const veteran = structuredClone(state.drivers.alonso);
    const capped = rookie(state);
    if (!veteran) throw new Error('Expected driver missing');
    capped.hidden.potential = 40;
    const rng = new Rng(4);
    for (let race = 0; race < 50; race++) {
      expect(learnFromRace(veteran, 2026, rng)).toEqual([]);
      expect(learnFromRace(capped, 2026, rng)).toEqual([]);
    }
  });
});

describe('generated talent', () => {
  it('creates juniors with unique ids and plausible ratings', () => {
    const state = game(2026);
    const rng = new Rng(5);
    for (let i = 0; i < 50; i++) {
      const driver = generateDriver(state, 2027, rng);
      expect(state.drivers[driver.id]).toBeUndefined();
      state.drivers[driver.id] = driver;
      expect(driver.code).toMatch(/^[A-Z]{3}$/);
      expect(overall(driver)).toBeGreaterThan(40);
      expect(overall(driver)).toBeLessThanOrEqual(driver.hidden.potential + 2);
    }
  });
});
