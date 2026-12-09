import { describe, expect, it } from 'vitest';
import { activeContracts, currentEntrants } from './entrants';
import {
  acceptJobOffer,
  BUDGET_FLOOR_M,
  hireStaff,
  makeJobOffers,
  offerContract,
  releaseForNextSeason,
  setDevelopmentFocus,
  setRaceCall,
  signingTargets,
  staffHireCostM,
  swapCandidates,
  swapDriverNow,
} from './manager';
import { startNextSeason } from './offseason';
import { playNextWeekend, playRestOfSeason } from './season';
import { startGame } from './startGame';
import type { GameState } from './types';
import { chooseStrategy } from './weekend/tyres';
import { getTrack } from '../data/tracks';
import { Rng } from './rng';

function managerGame(teamId = 'williams'): GameState {
  return startGame(
    { startYear: 2026, seedText: 'manager', name: 'M', id: 'm', createdAt: '' },
    { mode: 'manager', managerName: 'Test Principal', teamId },
  );
}

const nextYearSeats = (state: GameState, teamId: string, year: number) =>
  state.contracts.filter((c) => c.teamId === teamId && c.role === 'race' && c.startYear <= year && c.endYear >= year);

describe('team manager mode', () => {
  it('starts with the player in charge and a board target', () => {
    const state = managerGame();
    expect(state.mode).toBe('manager');
    expect(state.manager?.teamId).toBe('williams');
    expect(state.manager?.expectedPosition).toBeGreaterThan(0);
  });

  it('lets the player release a driver and sign a replacement who races for them next season', () => {
    let state = playRestOfSeason(managerGame());
    state = structuredClone(state);
    const seats = nextYearSeats(state, 'williams', 2027);
    for (const seat of seats) expect(releaseForNextSeason(state, seat.id).accepted).toBe(true);
    const target = signingTargets(state).find((t) => t.contractedTo === null && t.value < 80);
    if (!target) throw new Error('No affordable free driver found');
    const result = offerContract(state, target.driver.id, 2, target.askingK * 2);
    expect(result.accepted).toBe(true);
    const next = startNextSeason(state);
    const williams = currentEntrants(next).filter((e) => e.team.id === 'williams').map((e) => e.driver.id);
    expect(williams).toContain(target.driver.id);
    expect(williams).toHaveLength(2);
  });

  it('refuses a third race driver and a top driver who wants a better car', () => {
    const state = managerGame('cadillac');
    const target = signingTargets(state).find((t) => t.driver.id === 'verstappen');
    if (!target) throw new Error('Verstappen is not in the pool');
    expect(offerContract(state, 'verstappen', 2, target.askingK).accepted).toBe(false);
  });

  it('keeps the AI market away from the player team', () => {
    const state = playRestOfSeason(managerGame());
    const before = nextYearSeats(state, 'williams', 2027).map((c) => c.driverId).sort();
    const next = startNextSeason(state);
    const signedByAi = next.news.filter(
      (n) => n.year === 2026 && n.teamIds[0] === 'williams' && /leaves .* for Williams|buy .* out/.test(n.text),
    );
    expect(signedByAi).toEqual([]);
    const after = activeContracts(next, 'race').filter((c) => c.teamId === 'williams').map((c) => c.driverId);
    for (const id of before) expect(after).toContain(id);
  });

  it('sacks a manager the board has lost faith in, and other teams come calling', () => {
    let state = managerGame();
    state = structuredClone(state);
    if (!state.manager) throw new Error('No manager');
    state.manager.sinceYear = 2024;
    state.manager.confidence = 20;
    state.manager.expectedPosition = 1;
    const next = startNextSeason(playRestOfSeason(state));
    expect(next.manager?.teamId).toBeNull();
    expect(next.news.some((n) => n.text.includes('sack team principal'))).toBe(true);
    expect(next.manager?.offers.length).toBeGreaterThan(0);
  });

  it('does not sack a manager in their first season', () => {
    const state = structuredClone(managerGame());
    if (!state.manager) throw new Error('No manager');
    state.manager.confidence = 0;
    state.manager.expectedPosition = 1;
    const next = startNextSeason(playRestOfSeason(state));
    expect(next.manager?.teamId).toBe('williams');
  });

  it('charges pay above the asking salary to the budget', () => {
    const state = playRestOfSeason(managerGame());
    const draft = structuredClone(state);
    for (const seat of nextYearSeats(draft, 'williams', 2027)) releaseForNextSeason(draft, seat.id);
    const team = draft.teams.williams;
    const target = signingTargets(draft).find((t) => t.contractedTo === null && t.value < 80);
    if (!team || !target) throw new Error('Setup failed');
    const before = team.budgetM;
    expect(offerContract(draft, target.driver.id, 2, target.askingK + 1000).accepted).toBe(true);
    expect(team.budgetM).toBeCloseTo(before - 2, 1);
  });

  it('spends budget on staff', () => {
    const state = managerGame();
    const team = state.teams.williams;
    if (!team) throw new Error('No Williams');
    const budget = team.budgetM;
    const staff = team.staff.technical;
    const cost = staffHireCostM(team, 'technical');
    expect(hireStaff(state, 'technical').accepted).toBe(true);
    expect(team.staff.technical).toBeGreaterThan(staff);
    expect(team.budgetM).toBe(budget - cost);
  });

  it('aims upgrades at the area the player picks', () => {
    let state = structuredClone(managerGame());
    setDevelopmentFocus(state, 'reliability');
    for (let i = 0; i < 6; i++) state = playNextWeekend(state);
    const upgrades = state.teams.williams?.upgrades ?? [];
    expect(upgrades.length).toBeGreaterThan(0);
    expect(upgrades.every((u) => u.area === 'reliability')).toBe(true);
  });

  it('passes race calls to the player cars only', () => {
    const state = structuredClone(managerGame());
    const own = activeContracts(state, 'race').find((c) => c.teamId === 'williams');
    const other = activeContracts(state, 'race').find((c) => c.teamId === 'ferrari');
    if (!own || !other) throw new Error('Missing seats');
    setRaceCall(state, own.driverId, { pace: 'push', stops: 'two' });
    expect(() => setRaceCall(state, other.driverId, { pace: 'push', stops: 'one' })).toThrow();
    const entrant = currentEntrants(state).find((e) => e.driver.id === own.driverId);
    expect(entrant?.call).toEqual({ pace: 'push', stops: 'two' });
  });

  it('plans the number of stops the team asks for', () => {
    const track = getTrack('bahrain');
    expect(chooseStrategy(track, 57, 1, track.pitLoss, new Rng(1), 2).stints).toHaveLength(3);
    expect(chooseStrategy(track, 57, 1, track.pitLoss, new Rng(1), 1).stints).toHaveLength(2);
  });

  it('always finds a way back: even a disgraced manager gets an offer within a few winters', () => {
    const state = structuredClone(managerGame());
    if (!state.manager) throw new Error('No manager');
    state.manager.teamId = null;
    state.manager.reputation = 0;
    const rng = new Rng(7);
    let winters = 0;
    while (state.manager.offers.length === 0 && winters < 6) {
      makeJobOffers(state, rng);
      winters++;
    }
    expect(state.manager.offers.length).toBeGreaterThan(0);
  });

  it('takes a new job and runs the new team from the next season', () => {
    const state = structuredClone(playRestOfSeason(managerGame()));
    if (!state.manager) throw new Error('No manager');
    state.manager.offers = ['haas'];
    acceptJobOffer(state, 'haas');
    expect(state.manager.teamId).toBe('haas');
    expect(state.manager.sinceYear).toBe(2027);
    const haasBefore = nextYearSeats(state, 'haas', 2027).map((c) => c.driverId).sort();
    const next = startNextSeason(state);
    expect(next.manager?.teamId).toBe('haas');
    const haasAfter = activeContracts(next, 'race').filter((c) => c.teamId === 'haas').map((c) => c.driverId);
    for (const id of haasBefore) expect(haasAfter).toContain(id);
  });

  it('swaps a free agent in mid-season, within the budget floor', () => {
    const state = structuredClone(managerGame());
    const team = state.teams.williams;
    const incoming = swapCandidates(state)[0];
    const outgoing = activeContracts(state, 'race').find((c) => c.teamId === 'williams');
    if (!team || !incoming || !outgoing) throw new Error('Setup failed');
    outgoing.endYear = 2028;
    team.budgetM = BUDGET_FLOOR_M;
    const refused = swapDriverNow(state, incoming.id, outgoing.driverId);
    expect(refused.accepted).toBe(false);
    team.budgetM = 200;
    expect(swapDriverNow(state, incoming.id, outgoing.driverId).accepted).toBe(true);
    const racing = currentEntrants(state).filter((e) => e.team.id === 'williams').map((e) => e.driver.id);
    expect(racing).toContain(incoming.id);
    expect(racing).not.toContain(outgoing.driverId);
  });
});
