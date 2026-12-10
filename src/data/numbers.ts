/**
 * Real permanent race numbers (the system began in 2014), checked against
 * Wikipedia's list of Formula One driver numbers. A driver who changed
 * number gives the year each one starts. Drivers missing here (juniors who
 * never raced, one-race stand-ins) are given a free number by the sim.
 */
export const REAL_NUMBERS: Record<string, number | [fromYear: number, number: number][]> = {
  hamilton: 44,
  rosberg: 6,
  vettel: 5,
  ricciardo: 3,
  alonso: 14,
  raikkonen: 7,
  button: 22,
  magnussen: 20,
  massa: 19,
  bottas: 77,
  hulkenberg: 27,
  perez: 11,
  grosjean: 8,
  maldonado: 13,
  vergne: 25,
  kvyat: 26,
  gutierrez: 21,
  sutil: 99,
  bianchi: 17,
  chilton: 4,
  kobayashi: 10,
  ericsson: 9,
  lotterer: 45,
  verstappen: [[2014, 33], [2026, 3]],
  sainz: 55,
  nasr: 12,
  merhi: 98,
  stevens: 28,
  rossi: 53,
  wehrlein: 94,
  haryanto: 88,
  palmer: 30,
  ocon: 31,
  vandoorne: 2,
  gasly: 10,
  stroll: 18,
  giovinazzi: 99,
  hartley: 28,
  leclerc: 16,
  sirotkin: 35,
  norris: 4,
  russell: 63,
  albon: 23,
  kubica: 88,
  latifi: 6,
  aitken: 89,
  fittipaldi: 51,
  tsunoda: 22,
  mazepin: 9,
  schumacher: 47,
  zhou: 24,
  piastri: 81,
  sargeant: 2,
  lawson: 30,
  bearman: 87,
  colapinto: 43,
  antonelli: 12,
  bortoleto: 5,
  hadjar: 6,
  doohan: 7,
  lindblad: 41,
};

/** Who raced with number 1 in each real season; years missing had nobody on it. */
export const NUMBER_ONE_BY_YEAR: Record<number, string> = {
  2014: 'vettel',
  2022: 'verstappen',
  2023: 'verstappen',
  2024: 'verstappen',
  2025: 'verstappen',
  2026: 'norris',
};

/** Real champions who kept their own number rather than run 1. */
export const KEEPS_OWN_NUMBER = new Set(['hamilton']);

/** Retired in 2015 in memory of Jules Bianchi. */
export const RETIRED_NUMBER = 17;
export const RETIRED_FROM = 2015;

/** A real driver's own number in a given season, if they had one. */
export function realNumber(driverId: string, year: number): number | null {
  const entry = REAL_NUMBERS[driverId];
  if (entry === undefined) return null;
  if (typeof entry === 'number') return entry;
  let number: number | null = null;
  for (const [from, n] of entry) if (from <= year) number = n;
  return number ?? entry[0]?.[1] ?? null;
}
