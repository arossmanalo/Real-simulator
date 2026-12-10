import { describe, expect, it } from 'vitest';
import { createNewGame } from './newGame';
import { overall } from './ratings';
import { playRestOfSeason } from './season';
import { driverValue, headToHeadSurplus, reviewSeason, teamDesirability, type SeasonReview } from './valuation';

describe('season review', () => {
  const done = playRestOfSeason(
    createNewGame({ startYear: 2026, seedText: 'review', name: 'R', id: 'r', createdAt: '' }),
  );
  const reviews = reviewSeason(done.results, done.drivers);

  it('expects the higher-rated teammate to win the head-to-head', () => {
    const pairs = new Map<string, SeasonReview[]>();
    for (const review of reviews.values()) {
      pairs.set(review.teamId, [...(pairs.get(review.teamId) ?? []), review]);
    }
    let checked = 0;
    for (const [a, b] of pairs.values()) {
      const driverA = a && done.drivers[a.driverId];
      const driverB = b && done.drivers[b.driverId];
      if (!a || !b || !driverA || !driverB || overall(driverA) === overall(driverB)) continue;
      const stronger = overall(driverA) > overall(driverB) ? a : b;
      expect(stronger.expectedHeadToHead).toBeGreaterThan(0.5);
      checked++;
    }
    expect(checked).toBeGreaterThan(5);
  });

  it('does not mark a driver down for losing to a much better teammate as expected', () => {
    const review = [...reviews.values()][0];
    const driver = review && done.drivers[review.driverId];
    if (!review || !driver) throw new Error('No review to test with');
    const expectedLoss: SeasonReview = { ...review, races: 20, headToHead: 0.2, expectedHeadToHead: 0.2 };
    const evenMatch: SeasonReview = { ...review, races: 20, headToHead: 0.5, expectedHeadToHead: 0.5 };
    const underperformed: SeasonReview = { ...review, races: 20, headToHead: 0.2, expectedHeadToHead: 0.5 };
    expect(headToHeadSurplus(expectedLoss)).toBeCloseTo(0);
    expect(driverValue(driver, done.year, expectedLoss)).toBeCloseTo(driverValue(driver, done.year, evenMatch));
    expect(driverValue(driver, done.year, underperformed)).toBeLessThan(driverValue(driver, done.year, evenMatch));
  });
});

describe('team desirability', () => {
  it('ranks teams by their cars before the first race of a season', () => {
    const state = createNewGame({ startYear: 2026, seedText: 'd', name: '', id: '', createdAt: '' });
    const mercedes = state.teams.mercedes;
    const cadillac = state.teams.cadillac;
    if (!mercedes || !cadillac) throw new Error('Teams missing');
    expect(teamDesirability(mercedes, state) - teamDesirability(cadillac, state)).toBeGreaterThan(40);
  });
});
