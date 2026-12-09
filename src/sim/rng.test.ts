import { describe, expect, it } from 'vitest';
import { Rng, seedFromString } from './rng';

describe('Rng', () => {
  it('replays the same sequence from the same seed', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    const seqA = Array.from({ length: 5 }, () => a.next());
    const seqB = Array.from({ length: 5 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('continues the sequence when restored from its saved state', () => {
    const a = new Rng(7);
    a.next();
    a.next();
    const restored = new Rng(a.state);
    expect(restored.next()).toBe(a.next());
  });

  it('keeps int within inclusive bounds', () => {
    const rng = new Rng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) seen.add(rng.int(1, 3));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });

  it('produces a normal distribution with the requested mean and spread', () => {
    const rng = new Rng(3);
    const values = Array.from({ length: 20000 }, () => rng.normal(10, 2));
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const sd = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
    expect(mean).toBeCloseTo(10, 1);
    expect(sd).toBeCloseTo(2, 1);
  });

  it('respects weights', () => {
    const rng = new Rng(9);
    let heavy = 0;
    for (let i = 0; i < 10000; i++) {
      if (rng.weighted(['heavy', 'light'], (x) => (x === 'heavy' ? 9 : 1)) === 'heavy') heavy++;
    }
    expect(heavy / 10000).toBeGreaterThan(0.87);
    expect(heavy / 10000).toBeLessThan(0.93);
  });

  it('turns text seeds into stable numbers', () => {
    expect(seedFromString('monza')).toBe(seedFromString('monza'));
    expect(seedFromString('monza')).not.toBe(seedFromString('monaco'));
  });
});
