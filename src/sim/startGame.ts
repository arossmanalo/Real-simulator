import { startCareer, type CareerSetup } from './careerMode';
import { newManager, setBoardTarget } from './manager';
import { createNewGame, type NewGameOptions } from './newGame';
import { settleNumbers } from './numbers';
import { Rng } from './rng';
import type { GameState } from './types';

export type ModeSetup =
  | { mode: 'watch' }
  | { mode: 'manager'; managerName: string; teamId: string }
  | { mode: 'career'; career: CareerSetup };

/** Creates a new save in the chosen mode. */
export function startGame(options: NewGameOptions, setup: ModeSetup): GameState {
  const state = createNewGame(options);
  if (setup.mode === 'manager') {
    if (!state.teams[setup.teamId]?.active) throw new Error(`${setup.teamId} is not on the ${state.year} grid`);
    state.mode = 'manager';
    state.manager = newManager(setup.managerName, setup.teamId, state.year);
    setBoardTarget(state);
  } else if (setup.mode === 'career') {
    const rng = new Rng(state.rngState);
    startCareer(state, setup.career, rng);
    state.rngState = rng.state;
    settleNumbers(state);
  }
  return state;
}
