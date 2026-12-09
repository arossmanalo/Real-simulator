import type { RaceRecord, StandingRow, WeekendResult } from './types';

function emptyRow(id: string): StandingRow {
  return { id, points: 0, wins: 0, podiums: 0, poles: 0, finishCounts: [] };
}

function addFinish(row: StandingRow, position: number) {
  while (row.finishCounts.length < position) row.finishCounts.push(0);
  row.finishCounts[position - 1] = (row.finishCounts[position - 1] ?? 0) + 1;
}

/** Points first, then countback on best finishes (most wins, then most seconds, ...). */
export function compareStandings(a: StandingRow, b: StandingRow): number {
  if (b.points !== a.points) return b.points - a.points;
  const len = Math.max(a.finishCounts.length, b.finishCounts.length);
  for (let i = 0; i < len; i++) {
    const diff = (b.finishCounts[i] ?? 0) - (a.finishCounts[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return a.id.localeCompare(b.id);
}

function tally(
  results: WeekendResult[],
  keyOf: (entry: RaceRecord['entries'][number]) => string,
  poleKeyOf: (driverId: string, teamId: string) => string,
): StandingRow[] {
  const rows = new Map<string, StandingRow>();
  const row = (id: string) => {
    let r = rows.get(id);
    if (!r) {
      r = emptyRow(id);
      rows.set(id, r);
    }
    return r;
  };
  for (const weekend of results) {
    const pole = weekend.qualifying.entries[0];
    if (pole) row(poleKeyOf(pole.driverId, pole.teamId)).poles++;
    for (const entry of weekend.sprint?.entries ?? []) row(keyOf(entry)).points += entry.points;
    for (const entry of weekend.race.entries) {
      const r = row(keyOf(entry));
      r.points += entry.points;
      if (entry.status === 'finished') {
        if (entry.position === 1) r.wins++;
        if (entry.position <= 3) r.podiums++;
        addFinish(r, entry.position);
      }
    }
  }
  return [...rows.values()].sort(compareStandings);
}

export function driverStandings(results: WeekendResult[]): StandingRow[] {
  return tally(results, (e) => e.driverId, (driverId) => driverId);
}

export function constructorStandings(results: WeekendResult[]): StandingRow[] {
  return tally(results, (e) => e.teamId, (_, teamId) => teamId);
}
