import { describe, expect, it } from 'vitest';
import { createNewGame } from './newGame';
import { isSeasonComplete, playNextWeekend, playRestOfSeason, summariseSeason } from './season';
import { driverStandings } from './standings';

describe('season loop', () => {
  const start = createNewGame({ startYear: 2026, seedText: 'season', name: 'S', id: 's', createdAt: '' });

  it('advances one round without touching the previous state', () => {
    const next = playNextWeekend(start);
    expect(next.nextRound).toBe(1);
    expect(start.nextRound).toBe(0);
    expect(next.results).toHaveLength(1);
    expect(next.news.some((n) => n.kind === 'race')).toBe(true);
  });

  it('plays every round and refuses to go past the end', () => {
    const done = playRestOfSeason(start);
    expect(isSeasonComplete(done)).toBe(true);
    expect(done.results).toHaveLength(done.calendar.length);
    expect(() => playNextWeekend(done)).toThrow(/season is over/);
  });

  it('sums sprint and race points into the standings', () => {
    const done = playRestOfSeason(start);
    const total = driverStandings(done.results).reduce((s, r) => s + r.points, 0);
    const fromEntries = done.results.reduce(
      (s, w) => s + [...(w.sprint?.entries ?? []), ...w.race.entries].reduce((a, e) => a + e.points, 0),
      0,
    );
    expect(total).toBe(fromEntries);
    const summary = summariseSeason(done);
    expect(summary.winners).toHaveLength(done.calendar.length);
    expect(summary.driverStandings[0]?.teamId).not.toBeNull();
  });
});
