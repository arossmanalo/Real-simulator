import type { RaceRecord } from './types';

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
