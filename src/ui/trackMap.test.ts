import { describe, expect, it } from 'vitest';
import { TRACK_OUTLINES } from '../data/trackOutlines';
import { TRACKS } from '../data/tracks';
import type { RaceRecord } from '../sim/types';
import { carsAt, outlinePath, pointAt } from './trackMap';

function record(): RaceRecord {
  const entry = (driverId: string, grid: number) => ({
    driverId, teamId: 't', grid, position: grid, status: 'finished' as const, lapsCompleted: 2,
    totalTime: 0, points: 0, bestLap: null, fastestLap: false, pitStops: 0, retirementReason: null,
  });
  return {
    kind: 'race',
    laps: 2,
    weather: 'dry',
    entries: [entry('a', 1), entry('b', 2), entry('c', 3)],
    events: [],
    lapChart: [
      { lap: 1, order: ['a', 'b', 'c'], gaps: [0, 1, 50], status: 'green', weather: 'dry' },
      { lap: 2, order: ['b', 'a'], gaps: [0, 3], status: 'green', weather: 'dry' },
    ],
  };
}

describe('track outlines', () => {
  it('cover every circuit', () => {
    for (const id of Object.keys(TRACKS)) {
      const outline = TRACK_OUTLINES[id];
      expect(outline, id).toBeDefined();
      expect(outline?.points.length, id).toBeGreaterThan(60);
    }
  });

  it('wrap distances round the loop', () => {
    const path = outlinePath({ width: 10, height: 10, approximate: false, points: [0, 0, 10, 0, 10, 10, 0, 10] });
    expect(pointAt(path, 0)).toEqual([0, 0]);
    expect(pointAt(path, 0.125)).toEqual([5, 0]);
    expect(pointAt(path, 0.5)).toEqual([10, 10]);
    expect(pointAt(path, 1.875)).toEqual([0, 5]);
    expect(pointAt(path, -0.125)).toEqual([0, 5]);
  });
});

describe('cars on track', () => {
  it('lines the grid up behind the start line', () => {
    const cars = carsAt(record(), 0, 100);
    expect(cars.map((c) => c.driverId)).toEqual(['a', 'b', 'c']);
    expect(cars[0]?.distance).toBe(0);
    expect(cars[2]?.distance).toBeLessThan(cars[1]?.distance ?? 0);
  });

  it('puts a car a lap down a whole lap behind the leader', () => {
    const cars = carsAt(record(), 1, 50);
    expect(cars.find((c) => c.driverId === 'a')?.distance).toBe(1);
    expect(cars.find((c) => c.driverId === 'c')?.distance).toBe(0);
  });

  it('eases gaps between laps and drops cars that retire', () => {
    const cars = carsAt(record(), 1.5, 100);
    expect(cars.map((c) => c.driverId)).toEqual(['b', 'a']);
    // a led b by 1s after lap 1 and trailed by 3s after lap 2; halfway it is 1s behind.
    const a = cars.find((c) => c.driverId === 'a')?.distance ?? 0;
    const b = cars.find((c) => c.driverId === 'b')?.distance ?? 0;
    expect(b - a).toBeCloseTo(0.01);
  });
});
