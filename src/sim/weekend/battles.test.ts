import { describe, expect, it } from 'vitest';
import type { LapSnapshot, RaceRecord } from '../types';
import { battlesAt } from './battles';

function snapshot(lap: number, order: string[], gaps: number[], status: LapSnapshot['status'] = 'green'): LapSnapshot {
  return { lap, order, gaps, status, weather: 'dry' };
}

function race(lapChart: LapSnapshot[]): RaceRecord {
  return { kind: 'race', laps: lapChart.length, weather: 'dry', entries: [], events: [], lapChart };
}

describe('on-track battles', () => {
  const record = race([
    snapshot(1, ['a', 'b', 'c', 'd'], [0, 2.5, 3.2, 9]),
    snapshot(2, ['a', 'b', 'c', 'd'], [0, 2.0, 2.6, 9]),
    snapshot(3, ['a', 'c', 'b', 'd'], [0, 1.8, 2.3, 9]),
    snapshot(4, ['a', 'c', 'b', 'd'], [0, 0.9, 2.3, 3], 'safetyCar'),
    snapshot(5, ['a', 'c', 'b', 'd'], [0, 1.0, 1.6, 9]),
    snapshot(6, ['a', 'c', 'b', 'd'], [0, 1.0, 1.8, 9]),
  ]);

  it('finds a chaser closing within a second and counts how long they have been close', () => {
    expect(battlesAt(record, 2)).toEqual([{ position: 2, ahead: 'b', behind: 'c', gap: expect.closeTo(0.6), laps: 2 }]);
  });

  it('needs a lap before to judge whether a car is closing', () => {
    expect(battlesAt(record, 1)).toEqual([]);
  });

  it('drops a pair that is close but not closing', () => {
    expect(battlesAt(record, 6)).toEqual([]);
  });

  it('keeps a battle going after a pass inside the pair', () => {
    expect(battlesAt(record, 3)).toEqual([{ position: 2, ahead: 'c', behind: 'b', gap: expect.closeTo(0.5), laps: 3 }]);
    // The safety car lap does not count, so the streak starts again after it.
    expect(battlesAt(record, 5)).toEqual([{ position: 2, ahead: 'c', behind: 'b', gap: expect.closeTo(0.6), laps: 1 }]);
  });

  it('ignores bunching behind the safety car and laps that have not run', () => {
    expect(battlesAt(record, 4)).toEqual([]);
    expect(battlesAt(record, 0)).toEqual([]);
    expect(battlesAt(record, 9)).toEqual([]);
  });
});
