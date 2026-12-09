import { describe, expect, it } from 'vitest';
import { createNewGame } from '../sim/newGame';
import { exportSave, parseSaveFile } from './saves';

describe('save files', () => {
  const state = createNewGame({ startYear: 2014, seedText: 's', name: 'Save', id: 'a', createdAt: '2026-01-01' });

  it('round-trips through export and import', () => {
    expect(parseSaveFile(exportSave(state))).toEqual(state);
  });

  it('rejects text that is not JSON', () => {
    expect(() => parseSaveFile('not json')).toThrow(/not valid JSON/);
  });

  it('rejects other versions', () => {
    expect(() => parseSaveFile(JSON.stringify({ ...state, version: 99 }))).toThrow(/Unsupported save version 99/);
  });

  it('names missing fields', () => {
    const damaged: Record<string, unknown> = JSON.parse(exportSave(state));
    delete damaged.drivers;
    expect(() => parseSaveFile(JSON.stringify(damaged))).toThrow(/drivers/);
  });
});
