import type { LapSnapshot, RaceRecord } from '../types';

/** Cars this close at the line, in seconds, are racing each other. */
export const BATTLE_GAP = 1.0;

export interface Battle {
  /** Position of the car in front, 1-based. */
  position: number;
  ahead: string;
  behind: string;
  /** Interval at the end of the lap, seconds. */
  gap: number;
  /** Laps in a row these two have been within the battle gap, this one included. */
  laps: number;
}

function closePairs(snapshot: LapSnapshot): Map<string, { position: number; ahead: string; behind: string; gap: number }> {
  const pairs = new Map<string, { position: number; ahead: string; behind: string; gap: number }>();
  if (snapshot.status !== 'green') return pairs;
  for (let i = 1; i < snapshot.order.length; i++) {
    const ahead = snapshot.order[i - 1];
    const behind = snapshot.order[i];
    const gap = (snapshot.gaps[i] ?? 0) - (snapshot.gaps[i - 1] ?? 0);
    if (!ahead || !behind || gap > BATTLE_GAP) continue;
    pairs.set([ahead, behind].sort().join('|'), { position: i, ahead, behind, gap });
  }
  return pairs;
}

/**
 * Pairs of cars fighting on track at the end of `lap`: next to each other
 * in the order, within a second, under green flags, with the chaser closing
 * in or having just passed. Cars merely running in a train are not counted.
 */
export function battlesAt(record: RaceRecord, lap: number): Battle[] {
  const snapshot = record.lapChart[lap - 1];
  const before = record.lapChart[lap - 2];
  if (!snapshot || !before) return [];
  const now = closePairs(snapshot);
  const gapBefore = (id: string) => before.gaps[before.order.indexOf(id)];
  const battles: Battle[] = [];
  for (const [key, pair] of now) {
    const aheadBefore = gapBefore(pair.ahead);
    const behindBefore = gapBefore(pair.behind);
    if (aheadBefore === undefined || behindBefore === undefined) continue;
    const swapped = behindBefore < aheadBefore;
    const closing = pair.gap < behindBefore - aheadBefore;
    if (!swapped && !closing) continue;
    let laps = 1;
    for (let back = lap - 1; back >= 1; back--) {
      const earlier = record.lapChart[back - 1];
      if (!earlier || !closePairs(earlier).has(key)) break;
      laps++;
    }
    battles.push({ ...pair, laps });
  }
  return battles.sort((a, b) => a.position - b.position);
}
