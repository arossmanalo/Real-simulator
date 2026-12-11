import type { PracticeFocus, QualifyingApproach, WeekendPrep } from '../types';

/** Practice sessions on one focus beyond this many add nothing more. */
export const PREP_SESSIONS_COUNTED = 2;

type Focus = Exclude<PracticeFocus, 'balanced'>;

/**
 * What each practice session spent on a focus is worth: driver-score points
 * in qualifying and the race, and a change to tyre wear. Every focus costs
 * something elsewhere, so balanced stays a fair choice.
 */
export const PREP_EFFECTS: Record<Focus, { qualifying: number; race: number; wear: number }> = {
  qualifying: { qualifying: 0.6, race: -0.2, wear: 0 },
  race: { qualifying: -0.2, race: 0.5, wear: 0 },
  tyres: { qualifying: -0.2, race: 0, wear: -0.04 },
};

const FOCUSES: Focus[] = ['qualifying', 'race', 'tyres'];

function sessions(prep: WeekendPrep, focus: Focus): number {
  return Math.min(PREP_SESSIONS_COUNTED, prep[focus] ?? 0);
}

/** Driver-score points the weekend's practice work adds in a session. */
export function prepBonus(prep: WeekendPrep | undefined, session: 'qualifying' | 'race'): number {
  if (!prep) return 0;
  return FOCUSES.reduce((sum, focus) => sum + sessions(prep, focus) * PREP_EFFECTS[focus][session], 0);
}

/** Multiplier on tyre wear from the weekend's practice work. */
export function prepWearFactor(prep: WeekendPrep | undefined): number {
  if (!prep) return 1;
  return FOCUSES.reduce((factor, focus) => factor * (1 + sessions(prep, focus) * PREP_EFFECTS[focus].wear), 1);
}

/** Records one practice session run with the given focus. */
export function addPrep(prep: WeekendPrep, focus: PracticeFocus): WeekendPrep {
  if (focus === 'balanced') return prep;
  return { ...prep, [focus]: (prep[focus] ?? 0) + 1 };
}

/**
 * Qualifying approach: seconds added to the ideal lap, multipliers on the
 * lap-to-lap spread and on the chance of a mistake, and whether only the
 * last run counts. A safe driver gives up a little pace for laps they can
 * repeat. A risky one saves everything for one lap on the limit: quicker,
 * but a mistake on it cannot be undone, which can mean dropping out in Q1.
 */
export const QUALIFYING_APPROACHES: Record<
  QualifyingApproach,
  { pace: number; spread: number; mistakes: number; lastRunOnly: boolean }
> = {
  safe: { pace: 0.05, spread: 0.5, mistakes: 0.3, lastRunOnly: false },
  normal: { pace: 0, spread: 1, mistakes: 1, lastRunOnly: false },
  risky: { pace: -0.18, spread: 1, mistakes: 2, lastRunOnly: true },
};
