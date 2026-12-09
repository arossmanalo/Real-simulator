import type { Rng } from '../rng';
import type { Track } from '../types';

export type DryCompound = 'soft' | 'medium' | 'hard';
export type Compound = DryCompound | 'inter';

interface CompoundSpec {
  /** Pace offset versus a fresh soft, seconds on a 90 s lap. */
  offset: number;
  /** Lap time lost per lap of age, seconds, before track and car factors. */
  degradation: number;
  /** Laps before the tyre falls off a cliff at an average-wear track. */
  life: number;
}

export const COMPOUNDS: Record<Compound, CompoundSpec> = {
  soft: { offset: 0, degradation: 0.075, life: 20 },
  medium: { offset: 0.35, degradation: 0.048, life: 30 },
  hard: { offset: 0.7, degradation: 0.032, life: 42 },
  inter: { offset: 0, degradation: 0.05, life: 35 },
};

/**
 * Seconds a stop is worth beyond lap time on a track where passing is easy
 * (overtaking 1): fresh tyres win places on track. Where passing is hard,
 * track position matters more and teams stop less.
 */
export const FRESH_TYRE_VALUE = 18;

/** Extra time per lap once a tyre is past its life. */
const CLIFF_PER_LAP = 0.35;

/** How hard this car and driver are on their tyres; 1 is average. */
export function wearFactor(track: Track, carTyreWear: number, driverTyreManagement: number): number {
  const trackFactor = 0.4 + track.tyreWear * 1.2;
  const carFactor = 1.3 - (carTyreWear / 100) * 0.6;
  const driverFactor = 1.25 - (driverTyreManagement / 100) * 0.5;
  return trackFactor * carFactor * driverFactor;
}

/** Seconds a tyre of this age costs compared with a fresh soft. */
export function tyreTimeLoss(compound: Compound, age: number, wear: number, baseLapTime: number): number {
  const spec = COMPOUNDS[compound];
  const scale = baseLapTime / 90;
  const life = spec.life / wear;
  const cliff = age > life ? (age - life) * CLIFF_PER_LAP : 0;
  return (spec.offset + spec.degradation * wear * age + cliff) * scale;
}

export interface Strategy {
  /** Compound for each stint, in order. */
  stints: DryCompound[];
  /** Lap at the end of which each stop is made. */
  stopLaps: number[];
}

const PLANS: DryCompound[][] = [
  ['medium', 'hard'],
  ['hard', 'medium'],
  ['soft', 'hard'],
  ['medium', 'medium'],
  ['soft', 'medium', 'medium'],
  ['medium', 'hard', 'medium'],
  ['soft', 'hard', 'soft'],
  ['soft', 'medium', 'soft'],
  ['medium', 'hard', 'hard'],
];

function stintCost(compound: DryCompound, laps: number, wear: number, baseLapTime: number): number {
  let total = 0;
  for (let age = 0; age < laps; age++) total += tyreTimeLoss(compound, age, wear, baseLapTime);
  return total;
}

/** Splits a race between stints in proportion to how long each compound lasts. */
function splitLaps(stints: DryCompound[], laps: number, wear: number): number[] {
  const lives = stints.map((c) => COMPOUNDS[c].life / wear);
  const total = lives.reduce((a, b) => a + b, 0);
  const lengths = lives.map((l) => Math.max(1, Math.round((l / total) * laps)));
  const diff = laps - lengths.reduce((a, b) => a + b, 0);
  lengths[lengths.length - 1] = (lengths[lengths.length - 1] ?? 0) + diff;
  return lengths;
}

/**
 * Picks the cheapest plan from a few standard ones, with team-to-team noise
 * so not everyone runs the same strategy, and stop laps that wobble a little.
 */
export function chooseStrategy(
  track: Track,
  laps: number,
  wear: number,
  pitLoss: number,
  rng: Rng,
  /** Number of stops the team insists on; null picks the cheapest plan. */
  stops: number | null = null,
): Strategy {
  let best: { plan: DryCompound[]; lengths: number[]; cost: number } | null = null;
  const plans = stops === null ? PLANS : PLANS.filter((p) => p.length === stops + 1);
  for (const plan of plans.length > 0 ? plans : PLANS) {
    const lengths = splitLaps(plan, laps, wear);
    if (lengths.some((l) => l < 3)) continue;
    let cost = (plan.length - 1) * (pitLoss - FRESH_TYRE_VALUE * track.overtaking);
    plan.forEach((c, i) => {
      cost += stintCost(c, lengths[i] ?? 0, wear, track.baseLapTime);
    });
    cost += rng.normal(0, 3);
    if (!best || cost < best.cost) best = { plan, lengths, cost };
  }
  if (!best && stops !== null) return chooseStrategy(track, laps, wear, pitLoss, rng, null);
  if (!best) throw new Error(`No valid tyre strategy for a ${laps}-lap race`);

  const stopLaps: number[] = [];
  let lap = 0;
  for (let i = 0; i < best.lengths.length - 1; i++) {
    lap += best.lengths[i] ?? 0;
    stopLaps.push(Math.min(laps - 2, Math.max(2, lap + rng.int(-3, 3))));
  }
  return { stints: best.plan, stopLaps };
}
