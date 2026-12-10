import { KEEPS_OWN_NUMBER, NUMBER_ONE_BY_YEAR, realNumber, RETIRED_FROM, RETIRED_NUMBER } from '../data/numbers';
import { activeContracts } from './entrants';
import { addNews, driverName } from './news';
import { careerDriverId } from './player';
import type { Contract, GameState } from './types';

export const MIN_NUMBER = 2;
export const MAX_NUMBER = 99;
/** The driver the retired number belonged to keeps it in a world where he races on. */
const RETIRED_NUMBER_OWNER = 'bianchi';

/** A stable 32-bit hash of a driver id, so a free number never draws on the sim's dice. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Whether a driver may race with this number: 2–99, and not a retired number unless it is theirs. */
export function isAllowedNumber(n: number, driverId: string, year: number): boolean {
  if (!Number.isInteger(n) || n < MIN_NUMBER || n > MAX_NUMBER) return false;
  return !(n === RETIRED_NUMBER && year >= RETIRED_FROM && driverId !== RETIRED_NUMBER_OWNER);
}

/** The first allowed number not in `taken`, starting from one picked by the driver's id. */
export function freeNumber(driverId: string, year: number, taken: Set<number>): number {
  const span = MAX_NUMBER - MIN_NUMBER + 1;
  const start = hash(driverId) % span;
  for (let i = 0; i < span; i++) {
    const n = MIN_NUMBER + ((start + i) % span);
    if (!taken.has(n) && isAllowedNumber(n, driverId, year)) return n;
  }
  throw new Error('Every race number from 2 to 99 is taken');
}

/** The number a new driver asks for: their real one, else one picked from their id. */
export function preferredNumber(driverId: string, year: number): number {
  return realNumber(driverId, year) ?? freeNumber(driverId, year, new Set());
}

function seatOrder(a: Contract, b: Contract): number {
  if (a.role !== b.role) return a.role === 'race' ? -1 : 1;
  return a.startYear - b.startYear || a.driverId.localeCompare(b.driverId);
}

/**
 * The number each driver with a seat this season races with. Numbers are
 * unique among seat holders: the player's driver is settled first, then race
 * drivers, then reserves, and within each the longest-serving keeps a
 * contested number while the newcomer gets a free one. The reigning
 * champion who chose to run 1 shows 1 but keeps their own number reserved.
 */
export function raceNumbers(state: GameState): Map<string, number> {
  return resolveNumbers(state, careerDriverId(state), null);
}

/** Settles numbers for seat holders, `first` ahead of the rest and `without` left out. */
function resolveNumbers(state: GameState, first: string | null, without: string | null): Map<string, number> {
  const holders: string[] = [];
  if (first) holders.push(first);
  for (const c of [...activeContracts(state)].sort(seatOrder)) {
    if (c.driverId !== without && !holders.includes(c.driverId)) holders.push(c.driverId);
  }
  const taken = new Set<number>();
  const numbers = new Map<string, number>();
  for (const id of holders) {
    const driver = state.drivers[id];
    if (!driver) continue;
    const own = isAllowedNumber(driver.number, id, state.year) && !taken.has(driver.number)
      ? driver.number
      : freeNumber(id, state.year, taken);
    taken.add(own);
    numbers.set(id, own);
  }
  if (state.numberOne && numbers.has(state.numberOne)) numbers.set(state.numberOne, 1);
  return numbers;
}

/** The number a driver races with now, or their own number if they have no seat. */
export function raceNumber(state: GameState, driverId: string): number | null {
  return raceNumbers(state).get(driverId) ?? state.drivers[driverId]?.number ?? null;
}

/** Moves the player's driver off a number another driver already races with. */
export function unclashCareerNumber(state: GameState): void {
  const player = careerDriverId(state);
  const driver = player ? state.drivers[player] : undefined;
  if (!player || !driver) return;
  const taken = takenNumbers(state);
  if (taken.has(driver.number) || !isAllowedNumber(driver.number, player, state.year)) {
    driver.number = freeNumber(player, state.year, taken);
  }
}

/** Writes every seat holder's settled number back as their own, so it stays theirs next year. */
export function settleNumbers(state: GameState): void {
  const numbers = raceNumbers(state);
  for (const [id, n] of numbers) {
    const driver = state.drivers[id];
    if (driver && n !== 1) driver.number = n;
  }
}

/** The reigning drivers' champion, or null before any season has finished in the sim. */
export function reigningChampion(state: GameState): string | null {
  return state.history.at(-1)?.driverStandings[0]?.id ?? null;
}

/** Whether a champion the AI runs takes number 1: real ones as they did, three in four others. */
function aiTakesNumberOne(driverId: string): boolean {
  if (KEEPS_OWN_NUMBER.has(driverId)) return false;
  return hash(`${driverId}:one`) % 4 !== 0;
}

/**
 * Who runs number 1 this season. A new save follows the real year; later
 * seasons offer it to the reigning champion if they still have a race seat.
 * The player's champion takes it and may refuse it before round 1.
 */
export function chooseNumberOne(state: GameState): void {
  const champion = reigningChampion(state);
  if (!champion) {
    state.numberOne = NUMBER_ONE_BY_YEAR[state.year] ?? null;
    return;
  }
  const racing = activeContracts(state, 'race').some((c) => c.driverId === champion);
  const isPlayer = champion === careerDriverId(state);
  state.numberOne = racing && (isPlayer || aiTakesNumberOne(champion)) ? champion : null;
  if (state.numberOne && !isPlayer) {
    addNews(state, 'contract', `${driverName(state, champion)} will race with number 1 as champion.`, [champion]);
  }
}

/** Numbers are fixed for the season once a session has run. */
export function numbersLocked(state: GameState): boolean {
  return state.results.length > 0 || state.weekend !== null;
}

/** Numbers the player cannot take: those other seat holders race with, and the retired one. */
export function takenNumbers(state: GameState): Set<number> {
  const taken = new Set<number>();
  for (const [id, n] of resolveNumbers(state, null, careerDriverId(state))) {
    taken.add(n === 1 ? (state.drivers[id]?.number ?? n) : n);
  }
  return taken;
}

/** Why the player cannot pick this number, in plain words; null when they can. */
export function careerNumberProblem(state: GameState, n: number): string | null {
  const player = careerDriverId(state);
  if (!player) return 'Only a career driver can choose a number.';
  if (numbersLocked(state)) return 'Numbers are fixed once the season has started. Change it before round 1 next year.';
  if (!isAllowedNumber(n, player, state.year)) {
    return n === RETIRED_NUMBER ? 'Number 17 is retired.' : `Pick a whole number from ${MIN_NUMBER} to ${MAX_NUMBER}.`;
  }
  if (takenNumbers(state).has(n)) return `Number ${n} belongs to another driver.`;
  return null;
}

export function setCareerNumber(state: GameState, n: number): void {
  const problem = careerNumberProblem(state, n);
  const player = careerDriverId(state);
  if (problem || !player) throw new Error(problem ?? 'Only a career driver can choose a number.');
  const driver = state.drivers[player];
  if (!driver) throw new Error('Your driver is missing from this save');
  driver.number = n;
  addNews(state, 'contract', `${driverName(state, player)} will race with number ${n}.`, [player]);
}

/** The player is champion and the season has not started, so they may take or refuse 1. */
export function canChooseNumberOne(state: GameState): boolean {
  const player = careerDriverId(state);
  return player !== null && reigningChampion(state) === player && !numbersLocked(state)
    && activeContracts(state, 'race').some((c) => c.driverId === player);
}

export function setRunsNumberOne(state: GameState, runs: boolean): void {
  if (!canChooseNumberOne(state)) throw new Error('Only the reigning champion can choose number 1, before round 1');
  const player = careerDriverId(state);
  state.numberOne = runs ? player : null;
}
