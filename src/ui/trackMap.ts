import type { TrackOutline } from '../data/trackOutlines';
import type { RaceRecord } from '../sim/types';

/** Gap between grid slots at the start, seconds, as in the race sim. */
const GRID_SPACING = 0.22;
/** Laps behind the safety car take this much longer, as in the race sim. */
const SAFETY_CAR_FACTOR = 1.45;

export interface CarOnTrack {
  driverId: string;
  /** Laps covered, so 12.25 is a quarter of the way round lap 13. Negative on the grid. */
  distance: number;
}

/**
 * Where each running car is at a moment of the race. `progress` counts laps
 * led: 0 is the start, 1.5 is halfway round lap 2. Between two lap snapshots
 * the gaps are interpolated, so cars close up and drop back smoothly.
 */
export function carsAt(record: RaceRecord, progress: number, baseLapTime: number): CarOnTrack[] {
  const gridOrder = [...record.entries].sort((a, b) => a.grid - b.grid).map((e) => e.driverId);
  const clamped = Math.max(0, Math.min(record.laps, progress));
  if (clamped === 0) {
    return gridOrder.map((driverId, i) => ({ driverId, distance: 0 - (i * GRID_SPACING) / baseLapTime }));
  }

  const lap = Math.ceil(clamped);
  const fraction = clamped - (lap - 1);
  const end = record.lapChart[lap - 1];
  if (!end) return [];
  const start = record.lapChart[lap - 2];
  const startGap = new Map(
    start ? start.order.map((id, i) => [id, start.gaps[i] ?? 0]) : gridOrder.map((id, i) => [id, i * GRID_SPACING]),
  );
  const lapTime = baseLapTime * (end.status === 'green' ? 1 : SAFETY_CAR_FACTOR);
  const leaderDistance = lap - 1 + fraction;

  return end.order.map((driverId, i) => {
    const to = end.gaps[i] ?? 0;
    const from = startGap.get(driverId) ?? to;
    const gap = from + (to - from) * fraction;
    return { driverId, distance: leaderDistance - gap / lapTime };
  });
}

export interface OutlinePath {
  points: [number, number][];
  /** Distance from the first point to each point, the last entry being the full loop. */
  cumulative: number[];
}

export function outlinePath(outline: TrackOutline): OutlinePath {
  const points: [number, number][] = [];
  for (let i = 0; i + 1 < outline.points.length; i += 2) {
    points.push([outline.points[i] ?? 0, outline.points[i + 1] ?? 0]);
  }
  const cumulative = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1];
    const b = points[i % points.length];
    if (!a || !b) break;
    cumulative.push((cumulative[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { points, cumulative };
}

/** The point a given share of the way round the loop. Any number wraps to 0–1. */
export function pointAt(path: OutlinePath, share: number): [number, number] {
  const total = path.cumulative[path.cumulative.length - 1] ?? 0;
  const wrapped = ((share % 1) + 1) % 1;
  const target = wrapped * total;
  let lo = 0;
  let hi = path.cumulative.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((path.cumulative[mid] ?? 0) <= target) lo = mid;
    else hi = mid;
  }
  const a = path.points[lo];
  const b = path.points[(lo + 1) % path.points.length];
  if (!a || !b) return [0, 0];
  const segment = (path.cumulative[lo + 1] ?? 0) - (path.cumulative[lo] ?? 0);
  const t = segment === 0 ? 0 : (target - (path.cumulative[lo] ?? 0)) / segment;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
