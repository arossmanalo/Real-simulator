import { careerDriverId, managedTeamId } from './player';
import { driverStandings } from './standings';
import type { Entrant } from './weekend/entrant';
import type { Contract, GameState } from './types';

/** A teammate who likes the career driver less than this ignores orders to let them by. */
export const OBEY_BOND = 30;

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
      if (driver.id === playerDriver && state.career?.weekendPlan) entrant.plan = state.career.weekendPlan;
      entrants.push(entrant);
    }
  }
  if (playerDriver) assignTeamOrders(state, entrants, playerDriver);
  return entrants;
}

/**
 * Team orders only run in the career driver's team. The team's priority
 * goes to the driver with number-one status, otherwise to whoever has more
 * points this season; with neither, the team lets them race.
 */
function assignTeamOrders(state: GameState, entrants: Entrant[], playerId: string): void {
  const own = entrants.find((e) => e.driver.id === playerId);
  const mate = own && entrants.find((e) => e.team.id === own.team.id && e !== own);
  if (!own || !mate) return;
  let ownPriority: boolean;
  if (own.numberOne !== mate.numberOne) ownPriority = own.numberOne === true;
  else {
    const standings = driverStandings(state.results);
    const points = (id: string) => standings.find((r) => r.id === id)?.points ?? 0;
    if (points(own.driver.id) === points(mate.driver.id)) return;
    ownPriority = points(own.driver.id) > points(mate.driver.id);
  }
  const bond = state.career?.teammate?.driverId === mate.driver.id ? state.career.teammate.score : 50;
  own.teamOrders = { priority: ownPriority, obeys: state.career?.teamOrders !== 'ignore' };
  mate.teamOrders = { priority: !ownPriority, obeys: bond >= OBEY_BOND };
}
