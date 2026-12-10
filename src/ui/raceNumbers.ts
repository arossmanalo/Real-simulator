import { useMemo } from 'react';
import { raceNumbers } from '../sim/numbers';
import type { GameState } from '../sim/types';

/** Every driver's race number this season, worked out once per game state. */
export function useRaceNumbers(game: GameState): (driverId: string) => number | null {
  const numbers = useMemo(() => raceNumbers(game), [game]);
  return (driverId) => numbers.get(driverId) ?? game.drivers[driverId]?.number ?? null;
}
