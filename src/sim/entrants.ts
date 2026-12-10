import { careerDriverId, managedTeamId } from './player';
import type { Entrant } from './weekend/entrant';
import type { Contract, GameState } from './types';

export function activeContracts(state: GameState, role?: Contract['role']): Contract[] {
  return state.contracts.filter(
    (c) => c.startYear <= state.year && c.endYear >= state.year && (role === undefined || c.role === role),
  );
}

/** Race drivers for the current season, two per active team, in team order. */
export function currentEntrants(state: GameState): Entrant[] {
  const raceContracts = activeContracts(state, 'race');
  const entrants: Entrant[] = [];
  const playerTeam = managedTeamId(state);
  const playerDriver = careerDriverId(state);
  for (const team of Object.values(state.teams)) {
    if (!team.active) continue;
    const engine = state.engines[team.engineId];
    if (!engine) throw new Error(`Team ${team.id} uses unknown engine ${team.engineId}`);
    for (const contract of raceContracts.filter((c) => c.teamId === team.id)) {
      const driver = state.drivers[contract.driverId];
      if (!driver) throw new Error(`Contract ${contract.id} names unknown driver ${contract.driverId}`);
      const controlled = team.id === playerTeam || driver.id === playerDriver;
      const call = controlled ? state.raceCalls[driver.id] : undefined;
      const entrant: Entrant = call ? { driver, team, engine, call } : { driver, team, engine };
      if (contract.numberOne) entrant.numberOne = true;
      entrants.push(entrant);
    }
  }
  return entrants;
}
