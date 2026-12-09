import { describe, expect, it } from 'vitest';
import { careerTotals, fullCareer } from './career';
import { createNewGame } from './newGame';
import { playRestOfSeason } from './season';
import { startNextSeason } from './offseason';

function game(year: number) {
  return createNewGame({ startYear: year, seedText: 'career', name: 'C', id: 'c', createdAt: '' });
}

describe('career record', () => {
  it('starts a real driver with their real F1 record before the start year', () => {
    const state = game(2026);
    const hamilton = state.drivers.hamilton;
    if (!hamilton) throw new Error('Hamilton is not in the 2026 pool');
    const totals = careerTotals(fullCareer(state, hamilton));
    expect(totals.titles).toBe(7);
    expect(totals.wins).toBe(105);
    expect(totals.poles).toBe(104);
  });

  it('leaves out real seasons from the start year onwards', () => {
    const state = game(2014);
    const hamilton = state.drivers.hamilton;
    if (!hamilton) throw new Error('Hamilton is not in the 2014 pool');
    const rows = fullCareer(state, hamilton);
    expect(rows.every((r) => r.year < 2014)).toBe(true);
    expect(careerTotals(rows).titles).toBe(1);
  });

  it('adds simulated seasons after the real ones', () => {
    const next = startNextSeason(playRestOfSeason(game(2026)));
    const verstappen = next.drivers.verstappen;
    if (!verstappen) throw new Error('Verstappen is not in the pool');
    const rows = fullCareer(next, verstappen);
    const last = rows[rows.length - 1];
    expect(last?.year).toBe(2026);
    expect(last?.real).toBe(false);
    expect(rows.filter((r) => r.real)).toHaveLength(11);
  });

  it('gives generated drivers no real record', () => {
    const state = game(2026);
    const generated = Object.values(state.drivers).find((d) => !d.isReal);
    if (generated) expect(fullCareer(state, generated).some((r) => r.real)).toBe(false);
  });
});
