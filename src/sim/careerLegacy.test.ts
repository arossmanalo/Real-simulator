import { describe, expect, it } from 'vitest';
import { milestones, retireCareerDriver, setRetirement, teammateHistory } from './careerLegacy';
import { mustAnswerOffers } from './careerMode';
import { currentTeammateId } from './careerTeam';
import { activeContracts } from './entrants';
import { startNextSeason } from './offseason';
import { playNextWeekend } from './season';
import { startGame } from './startGame';
import { headToHeads } from './teamOrders';
import type { CareerState, GameState } from './types';

function careerGame(seedText = 'legacy'): GameState {
  return startGame({ startYear: 2026, seedText, name: 'L', id: 'l', createdAt: '' }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 22, talent: 'strong', startTeamId: 'haas' },
  });
}

function careerOf(state: GameState): CareerState {
  if (!state.career) throw new Error('No career');
  return state.career;
}

function raceDeals(state: GameState, year: number) {
  return state.contracts.filter((c) => c.role === 'race' && c.startYear <= year && c.endYear >= year);
}

function playSeason(state: GameState): GameState {
  let played = state;
  while (played.nextRound < played.calendar.length) played = playNextWeekend(played);
  return played;
}

describe('milestones', () => {
  it('dates each milestone to the season it came in, and leaves the rest to come', () => {
    const state = careerGame();
    const driver = state.drivers[careerOf(state).driverId];
    if (!driver) throw new Error('No driver');
    driver.career.push(
      { year: 2024, teamId: 'haas', starts: 24, wins: 0, podiums: 0, poles: 0, points: 6, championshipPosition: 15 },
      { year: 2025, teamId: 'haas', starts: 30, wins: 1, podiums: 3, poles: 0, points: 80, championshipPosition: 1 },
    );
    const byLabel = new Map(milestones(state, driver).map((m) => [m.label, m.year]));
    expect(byLabel.get('First race')).toBe(2024);
    expect(byLabel.get('First points')).toBe(2024);
    expect(byLabel.get('First podium')).toBe(2025);
    expect(byLabel.get('First win')).toBe(2025);
    expect(byLabel.get('World champion')).toBe(2025);
    expect(byLabel.get('50 starts')).toBe(2025);
    expect(byLabel.get('First pole')).toBeNull();
    expect(byLabel.get('100 starts')).toBeNull();
  });

  it('counts the season under way, but no title until it is over', () => {
    const state = playSeason(careerGame());
    const driver = state.drivers[careerOf(state).driverId];
    if (!driver) throw new Error('No driver');
    const byLabel = new Map(milestones(state, driver).map((m) => [m.label, m.year]));
    expect(byLabel.get('First race')).toBe(state.year);
    expect(byLabel.get('World champion')).toBeNull();
  });
});

describe('teammate records', () => {
  it('leaves a race out when one let the other by on orders', () => {
    const state = playSeason(careerGame());
    const id = careerOf(state).driverId;
    const before = headToHeads(state.results, id).reduce((n, r) => n + r.races, 0);
    const first = state.results[0];
    const mate = currentTeammateId(state);
    if (!first || !mate) throw new Error('No race');
    first.race.events.push({ lap: 30, kind: 'teamOrder', text: '', driverIds: [id, mate] });
    expect(headToHeads(state.results, id).reduce((n, r) => n + r.races, 0)).toBe(before - 1);
  });

  it('keeps each season\'s head-to-heads in the log, and adds the live season', () => {
    const played = playSeason(careerGame());
    const id = careerOf(played).driverId;
    const racing = played.drivers[id];
    if (!racing) throw new Error('No driver');
    const live = teammateHistory(played, racing);
    const next = startNextSeason(played);
    const driver = next.drivers[id];
    if (!driver) throw new Error('No driver');
    expect(driver.career.at(-1)?.teammates).toEqual(live.records);
    expect(teammateHistory(next, driver)).toEqual({ records: live.records, complete: true });
  });

  it('says when older seasons were logged without head-to-heads', () => {
    const state = careerGame();
    const driver = state.drivers[careerOf(state).driverId];
    if (!driver) throw new Error('No driver');
    driver.career.push({ year: 2025, teamId: 'haas', starts: 10, wins: 0, podiums: 0, poles: 0, points: 0, championshipPosition: 20 });
    expect(teammateHistory(state, driver).complete).toBe(false);
  });
});

describe('retirement', () => {
  it('needs no answer to offers once the driver has chosen to retire', () => {
    const state = playSeason(careerGame());
    careerOf(state).offers = [{ teamId: 'williams', role: 'race', years: 2, salaryK: 4000 }];
    for (const c of state.contracts) if (c.driverId === careerOf(state).driverId) c.endYear = state.year;
    expect(mustAnswerOffers(state)).toBe(true);
    setRetirement(state, 'watch');
    expect(mustAnswerOffers(state)).toBe(false);
  });

  it('turns a retiring driver into the principal of their last team', () => {
    const played = playSeason(careerGame());
    const id = careerOf(played).driverId;
    const teamId = activeContracts(played, 'race').find((c) => c.driverId === id)?.teamId;
    setRetirement(played, 'manager');
    const next = startNextSeason(played);

    expect(next.mode).toBe('manager');
    expect(next.career).toBeNull();
    expect(next.manager?.teamId).toBe(teamId);
    expect(next.manager?.sinceYear).toBe(next.year);
    expect(next.manager?.name).toBe('Test Driver');
    expect(next.drivers[id]?.status).toBe('retired');
    expect(next.drivers[id]?.career.at(-1)?.year).toBe(played.year);
    expect(next.retiredCareers).toEqual([{ driverId: id, year: played.year }]);
    expect(next.raceCalls).toEqual({});
    expect(raceDeals(next, next.year).some((c) => c.driverId === id)).toBe(false);
    expect(raceDeals(next, next.year).filter((c) => c.teamId === teamId)).toHaveLength(2);
    expect(next.manager?.expectedPosition).not.toBeNull();
    // The open seat went through the driver market, not the last-resort filler.
    const filler = next.news.filter((n) => n.teamIds.includes(teamId ?? '') && n.text.includes('to complete the'));
    expect(filler).toEqual([]);
  });

  it('carries on in watch mode when the driver chose to step away', () => {
    const played = playSeason(careerGame());
    setRetirement(played, 'watch');
    const next = startNextSeason(played);
    expect(next.mode).toBe('watch');
    expect(next.career).toBeNull();
    expect(next.manager).toBeNull();
  });

  it('changes nothing until the winter, and can be called off', () => {
    const state = careerGame();
    setRetirement(state, 'manager');
    const raced = playNextWeekend(state);
    expect(raced.mode).toBe('career');
    expect(raced.drivers[careerOf(raced).driverId]?.status).not.toBe('retired');
    setRetirement(raced, null);
    retireCareerDriver(raced, raced.year + 1);
    expect(raced.mode).toBe('career');
  });
});

describe('offers while retiring', () => {
  it('gets no offers for next season once retirement is announced', () => {
    let state = careerGame();
    while (state.nextRound < state.calendar.length - 1) state = playNextWeekend(state);
    // Out of contract after this season, so without the retirement every team could call.
    for (const c of state.contracts) if (c.driverId === careerOf(state).driverId) c.endYear = state.year;
    const asking = structuredClone(state);
    state.career = { ...careerOf(state), retirement: 'watch' };
    expect(careerOf(playNextWeekend(asking)).offers.length).toBeGreaterThan(0);
    expect(careerOf(playNextWeekend(state)).offers.filter((o) => o.replaces === undefined)).toEqual([]);
  });
});
