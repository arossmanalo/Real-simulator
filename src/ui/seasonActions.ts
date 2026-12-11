import { createContext, useContext } from 'react';

export interface SeasonActions {
  /** Asks before running the winter, then starts the next season. */
  startNextSeason: () => void;
  /** Label for the start button: names the run in progress, if any. */
  startLabel: string;
}

/**
 * The shell owns the start-next-season flow and its confirmation, so a button
 * elsewhere (the season-end block on home) opens the same dialog.
 */
export const SeasonActionsContext = createContext<SeasonActions | null>(null);

export function useSeasonActions(): SeasonActions | null {
  return useContext(SeasonActionsContext);
}
