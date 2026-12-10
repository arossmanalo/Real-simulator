import { activeContracts } from './entrants';
import { endContract, signContract } from './market';
import { addNews } from './news';
import type { Contract, GameState } from './types';

/** Watch saves always have god mode; career and manager saves only once the player switches it on. */
export function godModeOpen(state: GameState): boolean {
  return state.mode === 'watch' || state.godMode === true;
}

/** Switches god mode for a career or manager save, and says so in the news. */
export function setGodMode(state: GameState, on: boolean): void {
  if (state.mode === 'watch') throw new Error('Watch saves always have god mode');
  if (godModeOpen(state) === on) return;
  state.godMode = on;
  addNews(state, 'godMode', on ? 'God mode switched on for this save.' : 'God mode switched off for this save.');
}

/**
 * God-mode roster changes. Each keeps the grid valid: a team always has
 * exactly two race drivers, so placing a driver in a full team means
 * naming who makes way.
 */

export function releaseDriver(state: GameState, driverId: string): void {
  const driver = state.drivers[driverId];
  if (!driver) throw new Error(`Unknown driver ${driverId}`);
  for (const c of state.contracts.filter((c) => c.driverId === driverId && c.endYear >= state.year)) {
    endContract(c, state.year);
  }
  if (driver.status !== 'retired') driver.status = 'free';
}

/**
 * Puts a driver into a team's race seat for the rest of the current season
 * plus `extraYears`, replacing `replacedDriverId`. The replaced driver
 * becomes a free agent.
 */
export function placeDriver(
  state: GameState,
  driverId: string,
  teamId: string,
  replacedDriverId: string,
  extraYears: number,
): void {
  const driver = state.drivers[driverId];
  if (!driver) throw new Error(`Unknown driver ${driverId}`);
  if (!state.teams[teamId]?.active) throw new Error(`${teamId} is not on the grid`);
  if (driverId === replacedDriverId) throw new Error('A driver cannot replace themselves');
  const seat = activeContracts(state, 'race').find((c) => c.teamId === teamId && c.driverId === replacedDriverId);
  if (!seat) throw new Error(`${replacedDriverId} does not race for ${teamId}`);

  const found = activeContracts(state, 'race').find((c) => c.driverId === driverId);
  const previousSeat = found ? { teamId: found.teamId, endYear: found.endYear } : null;
  releaseDriver(state, driverId);
  endContract(seat, state.year);
  const replaced = state.drivers[replacedDriverId];
  if (replaced) replaced.status = 'free';

  signContract(state, driver, teamId, 'race', state.year, state.year + Math.max(0, extraYears));
  driver.status = 'racing';

  // A driver moved out of another race seat leaves a gap there: the replaced driver takes it.
  if (previousSeat && replaced) {
    signContract(state, replaced, previousSeat.teamId, 'race', state.year, previousSeat.endYear);
    replaced.status = 'racing';
  }
}

/** Extends a contract so it runs until `endYear`. */
export function extendContract(state: GameState, contractId: string, endYear: number): Contract {
  const contract = state.contracts.find((c) => c.id === contractId);
  if (!contract) throw new Error(`Unknown contract ${contractId}`);
  if (endYear < state.year) throw new Error('A contract cannot end before the current season');
  contract.endYear = endYear;
  return contract;
}
