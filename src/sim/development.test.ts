import { describe, expect, it } from 'vitest';
import { rollConcept, type ConceptKind } from './development';
import { Rng } from './rng';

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
});
