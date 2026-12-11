import { activeContracts } from '../sim/entrants';
import { careerDriverId, managedTeamId } from '../sim/player';
import type { GameState } from '../sim/types';

/** True for the player's own car: their team in manager mode, their driver in career mode. */
export function isMine(game: GameState, driverId: string | null, teamId: string | null): boolean {
  const team = managedTeamId(game);
  const driver = careerDriverId(game);
  return (team !== null && teamId === team) || (driver !== null && driverId === driver);
}

/** Row class for timing tables: marks the player's rows, keeping any other class. */
export function rowClass(game: GameState, driverId: string | null, teamId: string | null, other?: string): string | undefined {
  const classes = [other, isMine(game, driverId, teamId) ? 'mine' : undefined].filter(Boolean);
  return classes.length > 0 ? classes.join(' ') : undefined;
}

/**
 * Row class for team tables: the managed team, or in career mode the team
 * the player races for, so their side is findable in either mode.
 */
export function teamRowClass(game: GameState, teamId: string): string | undefined {
  const careerTeam = game.mode === 'career' && game.career
    ? activeContracts(game, 'race').find((c) => c.driverId === game.career?.driverId)?.teamId
    : undefined;
  return rowClass(game, null, teamId, careerTeam === teamId ? 'mine' : undefined);
}

/** Drivers in the player's race seats right now, for race instructions. */
export function playerCarIds(game: GameState): string[] {
  return activeContracts(game, 'race')
    .filter((c) => isMine(game, c.driverId, c.teamId))
    .map((c) => c.driverId);
}
