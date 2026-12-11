import type { RaceRecord, TeammateRecord, WeekendResult } from './types';

export type TeamOrderOutcome =
  /** The driver let their teammate by when told to. */
  | 'obeyed'
  /** The driver was told to let their teammate by and did not. */
  | 'ignored'
  /** The teammate let the driver by. */
  | 'favoured'
  /** The teammate was told to let the driver by and did not. */
  | 'refused';

/** What team orders meant for a driver in a race, if the team gave any. */
export function teamOrderOutcome(race: RaceRecord, driverId: string): TeamOrderOutcome | null {
  for (const e of race.events) {
    if (e.kind !== 'teamOrder' && e.kind !== 'teamOrderIgnored') continue;
    const [yielder, beneficiary] = e.driverIds;
    if (yielder === driverId) return e.kind === 'teamOrder' ? 'obeyed' : 'ignored';
    if (beneficiary === driverId) return e.kind === 'teamOrder' ? 'favoured' : 'refused';
  }
  return null;
}

/**
 * True when one of the two let the other by on orders. Head-to-head counts
 * leave that race out, so a driver is not marked down for obeying.
 */
export function swappedOnOrders(race: RaceRecord, a: string, b: string): boolean {
  return race.events.some((e) => e.kind === 'teamOrder' && e.driverIds.includes(a) && e.driverIds.includes(b));
}

/**
 * Race head-to-heads with each teammate in a set of weekends. A race where
 * one let the other by on orders is left out.
 */
export function headToHeads(results: WeekendResult[], driverId: string): TeammateRecord[] {
  const byMate = new Map<string, TeammateRecord>();
  for (const w of results) {
    const own = w.race.entries.find((e) => e.driverId === driverId);
    const mate = own && w.race.entries.find((e) => e.teamId === own.teamId && e.driverId !== driverId);
    if (!own || !mate || swappedOnOrders(w.race, driverId, mate.driverId)) continue;
    const record = byMate.get(mate.driverId) ?? { driverId: mate.driverId, races: 0, ahead: 0 };
    record.races++;
    if (own.position < mate.position) record.ahead++;
    byMate.set(mate.driverId, record);
  }
  return [...byMate.values()];
}
