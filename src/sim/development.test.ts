import { describe, expect, it } from 'vitest';
import { evolveTeamsForNewSeason, reworkChance, rollConcept, type ConceptKind } from './development';
import { createNewGame } from './newGame';
import { Rng } from './rng';
import { CAR_STAT_KEYS } from './types';

function outcomes(focus: number): Record<ConceptKind, number> {
  const rng = new Rng(7);
  const counts: Record<ConceptKind, number> = { nailed: 0, strong: 0, par: 0, missed: 0 };
  for (let i = 0; i < 4000; i++) counts[rollConcept(focus, rng).kind]++;
  return counts;
}

describe('regulation reset concepts', () => {
  it('lets a team that switched early nail the rules more often', () => {
    const early = outcomes(0.5);
    const late = outcomes(0.1);
    expect(early.nailed).toBeGreaterThan(late.nailed * 1.4);
    expect(early.missed).toBeLessThan(late.missed);
  });

  it('can leave any team with a missed concept or a nailed one', () => {
    for (const focus of [0, 0.25, 0.6]) {
      const counts = outcomes(focus);
      expect(counts.nailed, `focus ${focus}`).toBeGreaterThan(0);
      expect(counts.missed, `focus ${focus}`).toBeGreaterThan(0);
    }
  });

  it('gives big technical departments a better chance to rework a car that missed', () => {
    expect(reworkChance(95)).toBeGreaterThan(reworkChance(80));
    expect(reworkChance(80)).toBeGreaterThan(reworkChance(65));
    expect(reworkChance(65)).toBeGreaterThan(0);
    expect(reworkChance(99)).toBeLessThan(1);
  });

  it('lets a team that fell behind rework its car only early in a set of rules', () => {
    const base = createNewGame({ startYear: 2026, seedText: 'rework', name: 'R', id: 'r', createdAt: '' });
    const reworks = (nextYear: number) => {
      let count = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const state = structuredClone(base);
        const williams = state.teams.williams;
        if (!williams) throw new Error('Williams is not in the 2026 field');
        williams.staff.technical = 95;
        for (const key of CAR_STAT_KEYS) williams.car[key] -= 10;
        evolveTeamsForNewSeason(state, nextYear, new Rng(seed));
        if (state.news.some((n) => n.teamIds.includes('williams') && n.text.includes('found the answer'))) count++;
      }
      return count;
    };
    expect(reworks(2027)).toBeGreaterThan(10);
    expect(reworks(2029)).toBe(0);
  });
});
