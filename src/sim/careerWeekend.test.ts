import { describe, expect, it } from 'vitest';
import { SKILL_KEYS } from './aging';
import { ORDERS_IGNORED, ORDERS_OBEYED, weekendConfidenceChange } from './careerObjectives';
import { currentTeammateId, setTeamOrderReply, setWeekendPlan, teammateBond, updateTeammateBond } from './careerTeam';
import { currentEntrants, OBEY_BOND } from './entrants';
import { getTrack } from '../data/tracks';
import { Rng } from './rng';
import { runNextSession, skipNextSession } from './season';
import { startGame } from './startGame';
import { swappedOnOrders } from './teamOrders';
import type { CareerState, GameState, RaceEvent, WeekendResult } from './types';
import { rollWeekendForm, type Entrant } from './weekend/entrant';
import { runQualifying } from './weekend/qualifying';
import { simulateRace } from './weekend/race';
import { prepBonus, prepWearFactor } from './weekend/weekendPlan';

function careerGame(seedText = 'weekend'): GameState {
  return startGame({ startYear: 2026, seedText, name: 'W', id: 'w', createdAt: '' }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 22, talent: 'strong', startTeamId: 'haas' },
  });
}

function careerOf(state: GameState): CareerState {
  if (!state.career) throw new Error('No career');
  return state.career;
}

describe('practice focus', () => {
  it('trades one part of the weekend for another, up to two sessions', () => {
    expect(prepBonus({ qualifying: 2 }, 'qualifying')).toBeCloseTo(1.2);
    expect(prepBonus({ qualifying: 3 }, 'qualifying')).toBeCloseTo(1.2);
    expect(prepBonus({ qualifying: 2 }, 'race')).toBeCloseTo(-0.4);
    expect(prepBonus({ race: 1 }, 'race')).toBeCloseTo(0.5);
    expect(prepWearFactor({ tyres: 2 })).toBeCloseTo(0.92);
    expect(prepBonus(undefined, 'race')).toBe(0);
    expect(prepWearFactor(undefined)).toBe(1);
  });

  it('banks a session only when practice runs, and keeps it when the focus changes', () => {
    let state = careerGame();
    const id = careerOf(state).driverId;
    setWeekendPlan(state, { practice: 'race', qualifying: 'normal' });
    state = runNextSession(state, { watch: false });
    expect(state.weekend?.prep?.[id]).toEqual({ race: 1 });

    setWeekendPlan(state, { practice: 'tyres', qualifying: 'normal' });
    state = skipNextSession(state);
    expect(state.weekend?.prep?.[id]).toEqual({ race: 1 });
    state = runNextSession(state, { watch: false });
    expect(state.weekend?.prep?.[id]).toEqual({ race: 1, tyres: 1 });
  });

  it('gives no work to a car whose driver chose balanced', () => {
    let state = careerGame();
    state = runNextSession(state, { watch: false });
    expect(state.weekend?.prep).toBeUndefined();
  });
});

describe('qualifying approach', () => {
  it('drops a quick driver out in Q1 more often on a risky lap than a safe one', () => {
    const state = careerGame();
    const track = getTrack('monza');
    const id = careerOf(state).driverId;
    const driver = state.drivers[id];
    if (!driver) throw new Error('No driver');
    for (const key of SKILL_KEYS) driver.stats[key] = 95;
    const q1Exits = (approach: 'safe' | 'risky') => {
      let exits = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const rng = new Rng(seed);
        const entrants = currentEntrants(state).map((e) =>
          e.driver.id === id ? { ...e, plan: { practice: 'balanced' as const, qualifying: approach } } : e,
        );
        const form = rollWeekendForm(entrants, rng);
        const result = runQualifying('qualifying', entrants, track, 'dry', form, rng);
        if (result.entries.find((e) => e.driverId === id)?.q2 === null) exits++;
      }
      return exits;
    };
    expect(q1Exits('risky')).toBeGreaterThan(q1Exits('safe'));
  });
});

describe('team orders', () => {
  /**
   * Two cars of one team, the one with priority starting just behind its
   * teammate. Normally it is the quicker car; with `quickerYields` the car
   * told to move over is the quicker one, which would pass straight back.
   */
  function orderedGrid(state: GameState, obeys: boolean, quickerYields = false): Entrant[] {
    const id = careerOf(state).driverId;
    const entrants = currentEntrants(state);
    const own = entrants.find((e) => e.driver.id === id);
    const mate = own && entrants.find((e) => e.team.id === own.team.id && e !== own);
    if (!own || !mate) throw new Error('No teammates');
    const fast = { ...mate, driver: structuredClone(mate.driver), teamOrders: { priority: true, obeys: true } };
    const slow = { ...own, driver: structuredClone(own.driver), teamOrders: { priority: false, obeys } };
    for (const key of SKILL_KEYS) (quickerYields ? slow : fast).driver.stats[key] = 99;
    const rest = entrants.filter((e) => e !== own && e !== mate);
    return [slow, fast, ...rest];
  }

  function orderEvents(
    obeys: boolean,
    trackId = 'monaco',
    quickerYields = false,
  ): { event: RaceEvent; ahead: boolean; heldToFlag: boolean }[] {
    const state = careerGame();
    const found: { event: RaceEvent; ahead: boolean; heldToFlag: boolean }[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      const rng = new Rng(seed);
      const grid = orderedGrid(state, obeys, quickerYields);
      const form = rollWeekendForm(grid, rng);
      const track = getTrack(trackId);
      const race = simulateRace({
        kind: 'race', laps: track.laps, grid, track, weatherByLap: Array.from({ length: track.laps }, () => 'dry'),
        form, overtakeAid: true, rng,
      });
      for (const event of race.events.filter((e) => e.kind === 'teamOrder' || e.kind === 'teamOrderIgnored')) {
        const order = race.lapChart.find((l) => l.lap === event.lap)?.order ?? [];
        const [yielder, beneficiary] = event.driverIds;
        if (!yielder || !beneficiary) continue;
        const finish = (id: string) => race.entries.find((e) => e.driverId === id);
        const both = finish(yielder)?.status === 'finished' && finish(beneficiary)?.status === 'finished';
        // A later pit stop can still change the order; that is strategy, not a pass.
        const pittedAfter = race.events.some(
          (e) => e.kind === 'pit' && e.lap >= event.lap && (e.driverIds.includes(yielder) || e.driverIds.includes(beneficiary)),
        );
        const heldToFlag = !both || pittedAfter || (finish(beneficiary)?.position ?? 0) < (finish(yielder)?.position ?? 0);
        found.push({ event, ahead: order.indexOf(beneficiary) < order.indexOf(yielder), heldToFlag });
      }
    }
    return found;
  }

  it('swaps the cars when the driver obeys, and on the timing too', () => {
    const events = orderEvents(true);
    expect(events.length).toBeGreaterThan(0);
    for (const { event, ahead } of events) {
      expect(event.kind).toBe('teamOrder');
      expect(ahead).toBe(true);
    }
  });

  it('keeps the car that obeyed behind to the flag, even where passing is easy', () => {
    const events = orderEvents(true, 'monza', true);
    expect(events.length).toBeGreaterThan(0);
    for (const { heldToFlag } of events) expect(heldToFlag).toBe(true);
  });

  it('leaves the order alone when the driver ignores it', () => {
    const events = orderEvents(false);
    expect(events.length).toBeGreaterThan(0);
    for (const { event, ahead } of events) {
      expect(event.kind).toBe('teamOrderIgnored');
      expect(ahead).toBe(false);
    }
  });

  it('gives the priority to the number-one driver and the reply to the player', () => {
    const state = careerGame();
    const id = careerOf(state).driverId;
    const seat = state.contracts.find((c) => c.driverId === id && c.role === 'race');
    if (!seat) throw new Error('No seat');
    seat.numberOne = true;
    setTeamOrderReply(state, 'ignore');
    const own = currentEntrants(state).find((e) => e.driver.id === id);
    const mate = currentEntrants(state).find((e) => e.driver.id === currentTeammateId(state));
    expect(own?.teamOrders).toEqual({ priority: true, obeys: false });
    expect(mate?.teamOrders).toEqual({ priority: false, obeys: true });
  });

  it('lets cars race with no priority, and only in the player\'s team', () => {
    const state = careerGame();
    expect(currentEntrants(state).filter((e) => e.teamOrders)).toHaveLength(0);
  });
});

describe('what orders do to the career', () => {
  /** A finished weekend for the player, with an order event put in. */
  function weekendWith(state: GameState, kind: RaceEvent['kind'], yielderIsPlayer: boolean, playerAhead: boolean): WeekendResult {
    let played = state;
    while (played.results.length === 0) played = runNextSession(played, { watch: false });
    const result = structuredClone(played.results[0]);
    if (!result) throw new Error('No result');
    const id = careerOf(state).driverId;
    const mate = currentTeammateId(state);
    if (!mate) throw new Error('No teammate');
    const own = result.race.entries.find((e) => e.driverId === id);
    const other = result.race.entries.find((e) => e.driverId === mate);
    if (!own || !other) throw new Error('Missing entries');
    [own.position, other.position] = playerAhead ? [1, 2] : [2, 1];
    const ids = yielderIsPlayer ? [id, mate] : [mate, id];
    result.race.events.push({ lap: 30, kind, text: '', driverIds: ids });
    return result;
  }

  it('does not mark a driver down for letting their teammate by', () => {
    const state = careerGame();
    const targets = careerOf(state).targets;
    if (!targets) throw new Error('No targets');
    const result = weekendWith(state, 'teamOrder', true, false);
    const mate = currentTeammateId(state) ?? '';
    expect(swappedOnOrders(result.race, careerOf(state).driverId, mate)).toBe(true);
    const change = weekendConfidenceChange(targets, result, careerOf(state).driverId);
    const withoutOrder = structuredClone(result);
    withoutOrder.race.events = withoutOrder.race.events.filter((e) => e.kind !== 'teamOrder');
    expect(change).toBeGreaterThan(weekendConfidenceChange(targets, withoutOrder, careerOf(state).driverId));
    expect(change).toBeGreaterThanOrEqual(ORDERS_OBEYED - 1.5);
  });

  it('costs more confidence to ignore an order than the place earns', () => {
    const state = careerGame();
    const targets = careerOf(state).targets;
    if (!targets) throw new Error('No targets');
    const result = weekendWith(state, 'teamOrderIgnored', true, true);
    expect(weekendConfidenceChange(targets, result, careerOf(state).driverId)).toBeLessThan(0);
    expect(ORDERS_IGNORED).toBeLessThan(-4.2);
  });

  it('sours the teammate after an ignored order, until they stop obeying in return', () => {
    const state = careerGame();
    const mate = currentTeammateId(state);
    const result = weekendWith(state, 'teamOrderIgnored', true, true);
    updateTeammateBond(state, result);
    expect(teammateBond(state)).toBe(30);
    updateTeammateBond(state, result);
    expect(teammateBond(state)).toBe(10);
    expect(teammateBond(state)).toBeLessThan(OBEY_BOND);
    const seat = state.contracts.find((c) => c.driverId === careerOf(state).driverId && c.role === 'race');
    if (!seat) throw new Error('No seat');
    seat.numberOne = true;
    expect(currentEntrants(state).find((e) => e.driver.id === mate)?.teamOrders?.obeys).toBe(false);
  });
});
