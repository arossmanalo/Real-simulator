import { describe, expect, it } from 'vitest';
import { ageOn, overallFromStats, OVERALL_WEIGHTS } from './ratings';
import { carScore, idealLapTime } from './performance';
import type { DriverStats, EngineSupplier, Team, Track } from './types';

const flatStats = (value: number): DriverStats => ({
  pace: value,
  qualifying: value,
  racecraft: value,
  defending: value,
  consistency: value,
  tyreManagement: value,
  wet: value,
  starts: value,
  experience: value,
});

const track = (overrides: Partial<Track>): Track => ({
  id: 't',
  name: 'Test',
  country: 'Nowhere',
  laps: 50,
  baseLapTime: 90,
  pitLoss: 20,
  weights: { power: 1, drag: 1, highSpeed: 1, lowSpeed: 1, traction: 1 },
  tyreWear: 0.5,
  overtaking: 0.5,
  safetyCarRate: 0.4,
  rainChance: 0.1,
  street: false,
  ...overrides,
});

describe('overall rating', () => {
  it('uses weights that sum to 100', () => {
    expect(Object.values(OVERALL_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('equals the stat value when every stat is the same', () => {
    expect(overallFromStats(flatStats(80))).toBe(80);
  });

  it('values pace more than starts', () => {
    const fast = { ...flatStats(70), pace: 90 };
    const goodStarter = { ...flatStats(70), starts: 90 };
    expect(overallFromStats(fast)).toBeGreaterThan(overallFromStats(goodStarter));
  });
});

describe('ageOn', () => {
  it('counts a birthday only once it has passed', () => {
    expect(ageOn('1997-09-30', '2024-09-29')).toBe(26);
    expect(ageOn('1997-09-30', '2024-09-30')).toBe(27);
  });

  it('rejects malformed dates', () => {
    expect(() => ageOn('1997', '2024-01-01')).toThrow(/Invalid birth date/);
  });
});

describe('car fit to track', () => {
  const engine: EngineSupplier = { id: 'e', name: 'E', power: 95, reliability: 80 };
  const weakEngine: EngineSupplier = { ...engine, power: 75 };
  const powerCar: Team['car'] = {
    highSpeedDownforce: 75,
    lowSpeedGrip: 72,
    traction: 75,
    dragEfficiency: 95,
    tyreWear: 80,
    reliability: 80,
    pitCrew: 80,
  };
  const downforceCar: Team['car'] = {
    ...powerCar,
    highSpeedDownforce: 92,
    lowSpeedGrip: 95,
    traction: 92,
    dragEfficiency: 72,
  };
  const monza = track({ weights: { power: 4, drag: 3, highSpeed: 1, lowSpeed: 0.5, traction: 1 } });
  const monaco = track({ weights: { power: 0.3, drag: 0.2, highSpeed: 0.5, lowSpeed: 4, traction: 3 } });

  it('favours power at a power track and downforce at a twisty one', () => {
    expect(carScore(powerCar, engine, monza)).toBeGreaterThan(carScore(downforceCar, weakEngine, monza));
    expect(carScore(downforceCar, weakEngine, monaco)).toBeGreaterThan(carScore(powerCar, engine, monaco));
  });

  it('gives a faster lap to a better car and a better driver', () => {
    const t = track({});
    expect(idealLapTime(t, 90, 80, 'dry')).toBeLessThan(idealLapTime(t, 85, 80, 'dry'));
    expect(idealLapTime(t, 90, 90, 'dry')).toBeLessThan(idealLapTime(t, 90, 80, 'dry'));
    expect(idealLapTime(t, 90, 90, 'wet')).toBeGreaterThan(idealLapTime(t, 90, 90, 'dry'));
  });
});
