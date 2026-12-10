import { describe, expect, it } from 'vitest';
import { SEASONS } from '../data/seasons';
import { contrast, liveryFor } from './livery';

const GROUND = '#0d0f14';

describe('liveryFor', () => {
  const colours = new Set(Object.values(SEASONS).flatMap((season) => season.teams.map((t) => t.colour)));

  it.each([...colours])('keeps %s readable as a field and as text', (colour) => {
    const livery = liveryFor(colour);
    expect(contrast(livery.field, livery.ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(livery.text, GROUND)).toBeGreaterThanOrEqual(4.5);
  });

  it('deepens a mid-tone blue that neither ink can read on', () => {
    const livery = liveryFor('#006eff');
    expect(livery.ink).toBe('#f4f5f7');
    expect(livery.field).not.toBe('#006eff');
  });

  it('leaves a colour that already works untouched', () => {
    expect(liveryFor('#ffffff')).toEqual({ field: '#ffffff', ink: '#0d0f14', text: '#ffffff' });
  });

  it('falls back to a neutral for a missing or malformed colour', () => {
    expect(liveryFor(null).field).toBe('#9aa1b0');
    expect(liveryFor('red').field).toBe('#9aa1b0');
  });
});
