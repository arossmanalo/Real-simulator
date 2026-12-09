import { describe, expect, it } from 'vitest';
import { createNewGame } from '../sim/newGame';
import { playNextWeekend } from '../sim/season';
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

  it('opens a version 1 save from before session-by-session weekends', () => {
    const played = playNextWeekend(state);
    const old: Record<string, unknown> = JSON.parse(exportSave(played));
    delete old.weekend;
    old.version = 1;
    old.results = played.results.map((r) => {
      const copy: Record<string, unknown> = { ...r };
      delete copy.practice;
      return copy;
    });
    const upgraded = parseSaveFile(JSON.stringify(old));
    expect(upgraded.version).toBe(3);
    expect(upgraded.weekend).toBeNull();
    expect(upgraded.results[0]?.practice).toEqual([]);
    expect(upgraded.results[0]?.race).toEqual(played.results[0]?.race);
  });

  it('opens a version 2 save from before game modes in watch mode', () => {
    const old: Record<string, unknown> = JSON.parse(exportSave(state));
    for (const key of ['mode', 'manager', 'career', 'raceCalls']) delete old[key];
    old.version = 2;
    const upgraded = parseSaveFile(JSON.stringify(old));
    expect(upgraded.version).toBe(3);
    expect(upgraded.mode).toBe('watch');
    expect(upgraded.manager).toBeNull();
    expect(upgraded.career).toBeNull();
    expect(upgraded.raceCalls).toEqual({});
  });

  it('names missing fields', () => {
    const damaged: Record<string, unknown> = JSON.parse(exportSave(state));
    delete damaged.drivers;
    expect(() => parseSaveFile(JSON.stringify(damaged))).toThrow(/drivers/);
  });
});
