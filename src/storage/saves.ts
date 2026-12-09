import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { SAVE_VERSION, type GameState } from '../sim/types';

export interface SaveMeta {
  id: string;
  name: string;
  startYear: number;
  year: number;
  round: number;
  rounds: number;
  updatedAt: string;
}

interface SaveRecord {
  meta: SaveMeta;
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
  };
}

export async function listSaves(): Promise<SaveMeta[]> {
  const records = await (await db()).getAll('saves');
  return records.map((r) => r.meta).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadSave(id: string): Promise<GameState | null> {
  const record = await (await db()).get('saves', id);
  return record ? record.state : null;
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

const OBJECT_FIELDS = ['drivers', 'teams', 'engines', 'weatherOverrides'];
const ARRAY_FIELDS = ['contracts', 'calendar', 'results', 'history', 'news'];
const NUMBER_FIELDS = ['seed', 'rngState', 'startYear', 'year', 'nextRound', 'nextNewsId'];
const STRING_FIELDS = ['id', 'name', 'createdAt'];

function badFields(data: Record<string, unknown>): string[] {
  return [
    ...OBJECT_FIELDS.filter((k) => !isRecord(data[k])),
    ...ARRAY_FIELDS.filter((k) => !Array.isArray(data[k])),
    ...NUMBER_FIELDS.filter((k) => typeof data[k] !== 'number'),
    ...STRING_FIELDS.filter((k) => typeof data[k] !== 'string'),
  ];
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
  if (data.version !== SAVE_VERSION) {
    throw new Error(`Unsupported save version ${String(data.version)}; this app reads version ${SAVE_VERSION}.`);
  }
  if (!isGameState(data)) {
    throw new Error(`This save is damaged or incomplete (bad fields: ${badFields(data).join(', ')}).`);
  }
  return data;
}
