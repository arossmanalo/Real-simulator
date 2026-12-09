import type { GameState, PacePlan, RaceCall, StopPlan } from './types';

/** The team the player runs in manager mode; null in other modes or while out of a job. */
export function managedTeamId(state: GameState): string | null {
  return state.mode === 'manager' ? (state.manager?.teamId ?? null) : null;
}

/** The player's driver in career mode; null in other modes. */
export function careerDriverId(state: GameState): string | null {
  return state.mode === 'career' ? (state.career?.driverId ?? null) : null;
}

export const DEFAULT_RACE_CALL: RaceCall = { pace: 'balanced', stops: 'auto' };

export const PACE_PLANS: PacePlan[] = ['push', 'balanced', 'conserve'];
export const STOP_PLANS: StopPlan[] = ['auto', 'one', 'two'];
