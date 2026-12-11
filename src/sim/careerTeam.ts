import { OBEY_BOND, activeContracts } from './entrants';
import { careerDriverId } from './player';
import { teamOrderOutcome } from './teamOrders';
import type { GameState, PracticeFocus, QualifyingApproach, TeamOrderReply, WeekendPlan, WeekendResult } from './types';

export const DEFAULT_WEEKEND_PLAN: WeekendPlan = { practice: 'balanced', qualifying: 'normal' };
export const PRACTICE_FOCUSES: PracticeFocus[] = ['balanced', 'qualifying', 'race', 'tyres'];
export const QUALIFYING_APPROACH_KEYS: QualifyingApproach[] = ['safe', 'normal', 'risky'];
export const NEUTRAL_BOND = 50;

/** How each team-order outcome and a crash between them moves the bond with the teammate. */
const BOND_CHANGE = { obeyed: 8, ignored: -20, favoured: -4, refused: -6, collision: -15 } as const;
/** Morale the teammate gains when the player lets them by, and loses when the player will not. */
const MATE_MORALE = { obeyed: 5, ignored: -10 } as const;

function requireCareer(state: GameState) {
  if (state.mode !== 'career' || !state.career) throw new Error('This save is not in career mode');
  return state.career;
}

export function setWeekendPlan(state: GameState, plan: WeekendPlan): void {
  requireCareer(state).weekendPlan = plan;
}

export function setTeamOrderReply(state: GameState, reply: TeamOrderReply): void {
  requireCareer(state).teamOrders = reply;
}

/** The career driver's current race teammate, if they have a race seat. */
export function currentTeammateId(state: GameState): string | null {
  const id = careerDriverId(state);
  const seats = activeContracts(state, 'race');
  const own = seats.find((c) => c.driverId === id);
  return seats.find((c) => own && c.teamId === own.teamId && c.driverId !== id)?.driverId ?? null;
}

/** The bond with the current teammate; a new teammate starts neutral. */
export function teammateBond(state: GameState): number {
  const mate = currentTeammateId(state);
  const bond = state.career?.teammate;
  return bond && bond.driverId === mate ? bond.score : NEUTRAL_BOND;
}

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

/**
 * After each race: team orders and any crash between them move how the
 * career driver gets on with their teammate. Otherwise the bond eases back
 * towards neutral.
 */
export function updateTeammateBond(state: GameState, result: WeekendResult): void {
  const career = state.career;
  const id = careerDriverId(state);
  if (!career || !id) return;
  const own = result.race.entries.find((e) => e.driverId === id);
  const mateEntry = own && result.race.entries.find((e) => e.teamId === own.teamId && e.driverId !== id);
  if (!mateEntry) return;
  const mate = state.drivers[mateEntry.driverId];
  let score = career.teammate?.driverId === mateEntry.driverId ? career.teammate.score : NEUTRAL_BOND;
  const orders = teamOrderOutcome(result.race, id);
  const crashed = result.race.events.some(
    (e) => e.kind === 'collision' && e.driverIds.includes(id) && e.driverIds.includes(mateEntry.driverId),
  );
  if (orders) score += BOND_CHANGE[orders];
  if (crashed) score += BOND_CHANGE.collision;
  if (!orders && !crashed) score += Math.sign(NEUTRAL_BOND - score);
  if (mate && (orders === 'obeyed' || orders === 'ignored')) mate.morale = clamp(mate.morale + MATE_MORALE[orders]);
  career.teammate = { driverId: mateEntry.driverId, score: clamp(score) };
}

/** Plain words for a bond score. */
export function bondLabel(score: number): string {
  if (score >= 70) return 'Close';
  if (score >= 55) return 'Friendly';
  if (score >= OBEY_BOND + 10) return 'Neutral';
  if (score >= OBEY_BOND) return 'Tense';
  return 'Feud';
}
