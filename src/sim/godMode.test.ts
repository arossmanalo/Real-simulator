import { describe, expect, it } from 'vitest';
import { currentEntrants } from './entrants';
import { extendContract, godModeOpen, placeDriver, releaseDriver, setGodMode } from './godMode';
import { createNewGame } from './newGame';
import { playNextWeekend } from './season';
import { startGame } from './startGame';

const fresh = () => createNewGame({ startYear: 2026, seedText: 'god', name: 'G', id: 'g', createdAt: '' });

function seatOf(state: ReturnType<typeof fresh>, driverId: string) {
  return currentEntrants(state).find((e) => e.driver.id === driverId)?.team.id;
}

describe('god mode switch', () => {
  const options = { startYear: 2026, seedText: 'god', name: 'G', id: 'g', createdAt: '' };

  it('is always open in a watch save', () => {
    const state = fresh();
    expect(godModeOpen(state)).toBe(true);
    expect(() => setGodMode(state, false)).toThrow(/always/);
  });

  it('starts off in a manager save and switches with a news line', () => {
    const state = startGame(options, { mode: 'manager', managerName: 'P', teamId: 'williams' });
    expect(godModeOpen(state)).toBe(false);
    const before = state.news.length;
    setGodMode(state, true);
    expect(godModeOpen(state)).toBe(true);
    expect(state.news.at(-1)?.kind).toBe('godMode');
    setGodMode(state, true);
    expect(state.news).toHaveLength(before + 1);
    setGodMode(state, false);
    expect(godModeOpen(state)).toBe(false);
  });
});

describe('god mode roster changes', () => {
  it('puts a free driver into a seat and frees the replaced driver', () => {
    const state = fresh();
    placeDriver(state, 'drugovich', 'cadillac', 'bottas', 1);
    expect(seatOf(state, 'drugovich')).toBe('cadillac');
    expect(seatOf(state, 'bottas')).toBeUndefined();
    expect(state.drivers.bottas?.status).toBe('free');
    expect(currentEntrants(state)).toHaveLength(22);
    expect(() => playNextWeekend(state)).not.toThrow();
  });

  it('swaps two race drivers between teams', () => {
    const state = fresh();
    placeDriver(state, 'verstappen', 'cadillac', 'bottas', 0);
    expect(seatOf(state, 'verstappen')).toBe('cadillac');
    expect(seatOf(state, 'bottas')).toBe('red_bull');
    expect(currentEntrants(state)).toHaveLength(22);
  });

  it('rejects a replacement who is not in that team', () => {
    const state = fresh();
    expect(() => placeDriver(state, 'drugovich', 'cadillac', 'verstappen', 0)).toThrow(/does not race for/);
  });

  it('releases and extends contracts', () => {
    const state = fresh();
    const contract = state.contracts.find((c) => c.driverId === 'norris');
    if (!contract) throw new Error('No contract');
    extendContract(state, contract.id, 2032);
    expect(contract.endYear).toBe(2032);
    releaseDriver(state, 'hirakawa');
    expect(state.drivers.hirakawa?.status).toBe('free');
  });
});
