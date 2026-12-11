import type { RaceEntry } from '../sim/types';

export function lapTime(seconds: number | null): string {
  if (seconds === null) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

export function gap(seconds: number): string {
  return `+${seconds.toFixed(3)}`;
}

/** Race time as h:mm:ss.sss. */
export function raceTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}

export function raceGap(entry: RaceEntry, winner: RaceEntry | undefined, laps: number): string {
  if (entry.status === 'dnf') return entry.retirementReason ?? 'DNF';
  if (!winner || entry.driverId === winner.driverId) return raceTime(entry.totalTime);
  const lapsDown = laps - entry.lapsCompleted;
  if (lapsDown > 0) return `+${lapsDown} lap${lapsDown > 1 ? 's' : ''}`;
  return gap(entry.totalTime - winner.totalTime);
}

export function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
}

export function money(thousands: number): string {
  return thousands >= 1000 ? `$${(thousands / 1000).toFixed(1)}M` : `$${thousands}k`;
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

/** The class that colours a finish gold, silver or bronze; empty off the podium. */
export function podiumClass(position: number): string {
  return position >= 1 && position <= 3 ? `podium-${position}` : '';
}
