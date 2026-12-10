import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { SAVE_VERSION, type GameMode, type GameState } from '../sim/types';

export interface SaveMeta {
  id: string;
  name: string;
  startYear: number;
  year: number;
  round: number;
  rounds: number;
  updatedAt: string;
  mode: GameMode;
}

/** Saves stored before game modes have no mode in their summary. */
type StoredMeta = Omit<SaveMeta, 'mode'> & { mode?: GameMode };

interface SaveRecord {
  meta: StoredMeta;
  state: GameState;
}

interface PaddockDb extends DBSchema {
  saves: { key: string; value: SaveRecord };
}

const DB_NAME = 'paddock';
let dbPromise: Promise<IDBPDatabase<PaddockDb>> | null = null;

function db(): Promise<IDBPDatabase<PaddockDb>> {
  dbPromise ??= openDB<PaddockDb>(DB_NAME, 1, {
    upgrade(database) {
      database.createObjectStore('saves', { keyPath: 'meta.id' });
    },
  });
  return dbPromise;
}

export function metaFor(state: GameState, updatedAt: string): SaveMeta {
  return {
    id: state.id,
    name: state.name,
    startYear: state.startYear,
    year: state.year,
    round: state.nextRound,
    rounds: state.calendar.length,
    updatedAt,
    mode: state.mode,
  };
}

export async function listSaves(): Promise<SaveMeta[]> {
  const records = await (await db()).getAll('saves');
  return records
    .map((r): SaveMeta => ({ ...r.meta, mode: r.meta.mode ?? 'watch' }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadSave(id: string): Promise<GameState | null> {
  const record = await (await db()).get('saves', id);
  if (!record) return null;
  const data: unknown = record.state;
  if (!isRecord(data)) throw new Error('The stored save is damaged. Delete it from the saves list.');
  return toGameState(data);
}

export async function writeSave(state: GameState): Promise<void> {
  await (await db()).put('saves', { meta: metaFor(state, new Date().toISOString()), state });
}

export async function deleteSave(id: string): Promise<void> {
  await (await db()).delete('saves', id);
}

export function exportSave(state: GameState): string {
  return JSON.stringify(state);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

const OBJECT_FIELDS = ['drivers', 'teams', 'engines', 'weatherOverrides', 'raceCalls'];
const MODES = ['watch', 'manager', 'career'];
const ARRAY_FIELDS = ['contracts', 'calendar', 'results', 'history', 'news'];
const NUMBER_FIELDS = ['seed', 'rngState', 'startYear', 'year', 'nextRound', 'nextNewsId'];
const STRING_FIELDS = ['id', 'name', 'createdAt'];

function badFields(data: Record<string, unknown>): string[] {
  return [
    ...OBJECT_FIELDS.filter((k) => !isRecord(data[k])),
    ...ARRAY_FIELDS.filter((k) => !Array.isArray(data[k])),
    ...NUMBER_FIELDS.filter((k) => typeof data[k] !== 'number'),
    ...STRING_FIELDS.filter((k) => typeof data[k] !== 'string'),
    ...(data.weekend === null || isRecord(data.weekend) ? [] : ['weekend']),
    ...(MODES.includes(String(data.mode)) ? [] : ['mode']),
    ...(data.manager === null || isRecord(data.manager) ? [] : ['manager']),
    ...(data.career === null || isRecord(data.career) ? [] : ['career']),
  ];
}

/**
 * Brings a save written by an older version of the app up to the current
 * shape. Version 1 had no practice sessions and no part-run weekend;
 * version 2 had no game modes, so it opens in watch mode.
 */
export function upgradeSave(data: Record<string, unknown>): Record<string, unknown> {
  let upgraded = data;
  if (upgraded.version === 1) {
    const results = Array.isArray(upgraded.results)
      ? upgraded.results.map((r: unknown) => (isRecord(r) ? { ...r, practice: r.practice ?? [] } : r))
      : upgraded.results;
    upgraded = { ...upgraded, version: 2, results, weekend: null };
  }
  if (upgraded.version === 2) {
    upgraded = { ...upgraded, version: 3, mode: 'watch', manager: null, career: null, raceCalls: {} };
  }
  return upgraded;
}

function isGameState(data: Record<string, unknown>): data is Record<string, unknown> & GameState {
  return data.version === SAVE_VERSION && badFields(data).length === 0;
}

/**
 * Parses an exported save file. Checks the version and the shape of the
 * top-level fields so a wrong file fails with a clear message.
 */
export function parseSaveFile(text: string): GameState {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON. Choose a save exported from this simulator.');
  }
  if (!isRecord(data)) throw new Error('This file is not a simulator save.');
  return toGameState(data);
}

/** Upgrades an older save, then checks its version and top-level fields. */
function toGameState(raw: Record<string, unknown>): GameState {
  const data = upgradeSave(raw);
  if (data.version !== SAVE_VERSION) {
    throw new Error(`Unsupported save version ${String(data.version)}; this app reads version ${SAVE_VERSION}.`);
  }
  if (!isGameState(data)) {
    throw new Error(`This save is damaged or incomplete (bad fields: ${badFields(data).join(', ')}).`);
  }
  return data;
}
