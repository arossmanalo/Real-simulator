import { describe, expect, it } from 'vitest';
import { SEASONS } from '../data/seasons';
import { numberLivery, TEAM_LOOKS } from '../data/teamLiveries';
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
    expect(liveryFor('#ff8000')).toEqual({ field: '#ff8000', ink: '#0d0f14', text: '#ff8000' });
  });

  it('gives a near-white team a darker second tone for its marks, keeping the real field', () => {
    for (const colour of ['#ffffff', '#e6e6e6']) {
      const livery = liveryFor(colour);
      expect(livery.field).toBe(colour);
      expect(contrast(livery.text, '#f4f5f7')).toBeGreaterThanOrEqual(1.8);
      expect(contrast(livery.text, GROUND)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('falls back to a neutral for a missing or malformed colour', () => {
    expect(liveryFor(null).field).toBe('#9aa1b0');
    expect(liveryFor('red').field).toBe('#9aa1b0');
  });
});

describe('team looks', () => {
  const grids = Object.entries(SEASONS).map(([year, season]) => ({ year: Number(year), ids: season.teams.map((t) => t.id) }));

  it.each(grids)('gives every $year team its own number livery and emblem shape', ({ year, ids }) => {
    for (const id of ids) expect(TEAM_LOOKS[id], id).toBeDefined();
    const shapes = ids.map((id) => TEAM_LOOKS[id]?.shape);
    expect(new Set(shapes).size).toBe(ids.length);
    for (const id of ids) expect(numberLivery(id, year, '#888888')).toBe(numberLivery(id, year, '#000000'));
  });

  const liveries = Object.entries(TEAM_LOOKS).flatMap(([id, look]) => look.liveries.map(([from, l]) => ({ name: `${id} ${from}`, ...l })));

  it.each(liveries)('keeps the $name number readable on the dark ground', ({ base, trim }) => {
    expect(Math.max(contrast(base, GROUND), contrast(trim, GROUND))).toBeGreaterThanOrEqual(3);
    expect(contrast(base, trim)).toBeGreaterThanOrEqual(1.5);
  });

  it('uses the newest livery that has started', () => {
    expect(numberLivery('mclaren', 2016, '#000000').base).toBe('#c8ccd0');
    expect(numberLivery('mclaren', 2030, '#000000').base).toBe('#ff8000');
  });
});
