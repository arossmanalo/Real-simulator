import { describe, expect, it } from 'vitest';
import { SKILL_KEYS } from './aging';
import { acceptCareerOffer, updateNextSeasonOffers } from './careerMode';
import { careerEarningsK, MAX_TALKS, negotiateCareerOffer, teamAppetite, type ContractAsk } from './careerNegotiation';
import { activeContracts, currentEntrants } from './entrants';
import { Rng } from './rng';
import { playNextWeekend } from './season';
import { startGame } from './startGame';
import type { CareerOffer, CareerState, GameState } from './types';

const BASE_OFFER: CareerOffer = { teamId: 'williams', role: 'race', years: 2, salaryK: 4000 };

function withOffer(offer: CareerOffer = BASE_OFFER, seedText = 'talks'): GameState {
  const state = startGame({ startYear: 2026, seedText, name: 'N', id: 'n', createdAt: '' }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 20, talent: 'strong', startTeamId: 'haas' },
  });
  careerOf(state).offers = [{ ...offer }];
  return state;
}

function careerOf(state: GameState): CareerState {
  if (!state.career) throw new Error('No career');
  return state.career;
}

function ask(changes: Partial<ContractAsk>): ContractAsk {
  return { salaryK: BASE_OFFER.salaryK, years: BASE_OFFER.years, numberOne: false, releaseClause: false, ...changes };
}

describe('contract negotiation', () => {
  it('agrees to a modest raise, and signing carries the agreed salary into the contract', () => {
    const state = withOffer();
    const result = negotiateCareerOffer(state, 0, ask({ salaryK: 4200 }));
    expect(result.outcome).toBe('agreed');
    expect(careerOf(state).offers[0]?.salaryK).toBe(4200);
    acceptCareerOffer(state, 0);
    const signed = state.contracts.find((c) => c.driverId === careerOf(state).driverId && c.teamId === 'williams');
    expect(signed?.salaryK).toBe(4200);
  });

  it('walks away from an outrageous demand and does not call again', () => {
    const state = withOffer();
    const result = negotiateCareerOffer(state, 0, ask({ salaryK: 12000 }));
    expect(result.outcome).toBe('walked');
    expect(careerOf(state).offers).toEqual([]);
    expect(careerOf(state).declined).toContain('williams');
  });

  it('meets a stretching demand partway with terms of its own', () => {
    const state = withOffer();
    const driver = state.drivers[careerOf(state).driverId];
    if (!driver) throw new Error('Driver missing');
    const onTable = careerOf(state).offers[0];
    if (!onTable) throw new Error('No offer');
    const appetite = teamAppetite(state, onTable, driver);
    const askedK = Math.round(BASE_OFFER.salaryK * (1 + appetite * 1.6));
    const result = negotiateCareerOffer(state, 0, ask({ salaryK: askedK }));
    expect(result.outcome).toBe('countered');
    const counter = careerOf(state).offers[0];
    expect(counter?.salaryK).toBeGreaterThan(BASE_OFFER.salaryK);
    expect(counter?.salaryK).toBeLessThan(askedK);
    expect(counter?.talks).toBe(1);
  });

  it('stops listening after too many rounds of talks', () => {
    const state = withOffer();
    let last = '';
    for (let round = 0; round < MAX_TALKS; round++) {
      const current = careerOf(state).offers[0];
      if (!current) break;
      last = negotiateCareerOffer(state, 0, ask({ salaryK: Math.round(current.salaryK * 1.35) })).outcome;
    }
    expect(last).toBe('walked');
    expect(careerOf(state).offers).toEqual([]);
  });

  it('charges less for number-one status to a driver clearly faster than the teammate', () => {
    const plain = withOffer();
    const star = withOffer();
    const driver = star.drivers[careerOf(star).driverId];
    if (!driver) throw new Error('Driver missing');
    for (const key of SKILL_KEYS) driver.stats[key] = 95;
    expect(negotiateCareerOffer(plain, 0, ask({ numberOne: true })).outcome).not.toBe('agreed');
    expect(negotiateCareerOffer(star, 0, ask({ numberOne: true })).outcome).toBe('agreed');
  });

  it('races a number-one driver with priority once the deal starts', () => {
    const state = withOffer({ ...BASE_OFFER, replaces: undefined });
    const id = careerOf(state).driverId;
    const seat = activeContracts(state, 'race').find((c) => c.driverId === id);
    if (!seat) throw new Error('No seat');
    expect(currentEntrants(state).find((e) => e.driver.id === id)?.numberOne).toBeUndefined();
    seat.numberOne = true;
    expect(currentEntrants(state).find((e) => e.driver.id === id)?.numberOne).toBe(true);
  });

  it('lets a somewhat better team call a driver under contract only with a release clause', () => {
    // One season for both cases, so only the clause differs when the teams call.
    let state = withOffer(BASE_OFFER, 'release');
    careerOf(state).offers = [];
    const id = careerOf(state).driverId;
    const driver = state.drivers[id];
    const seat = activeContracts(state, 'race').find((c) => c.driverId === id);
    if (!driver || !seat) throw new Error('No seat');
    for (const key of SKILL_KEYS) driver.stats[key] = 93;
    seat.endYear = state.year + 1;
    while (state.nextRound < state.calendar.length - 1) state = playNextWeekend(state);
    const offersFor = (releaseClause: boolean) => {
      const draft = structuredClone(state);
      const own = activeContracts(draft, 'race').find((c) => c.driverId === id);
      if (!own) throw new Error('No seat');
      own.releaseClause = releaseClause;
      careerOf(draft).offers = [];
      draft.nextRound = draft.calendar.length;
      updateNextSeasonOffers(draft, new Rng(1));
      return careerOf(draft).offers.filter((o) => o.replaces === undefined && o.role === 'race').length;
    };
    expect(offersFor(true)).toBeGreaterThan(offersFor(false));
  }, 60_000);

  it('adds up salary from every season a deal has paid', () => {
    const state = withOffer();
    const id = careerOf(state).driverId;
    expect(careerEarningsK(state, id)).toBe(0);
    state.nextRound = 1;
    const seat = activeContracts(state, 'race').find((c) => c.driverId === id);
    expect(careerEarningsK(state, id)).toBe(seat?.salaryK);
  });
});
