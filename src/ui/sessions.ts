import type { SessionId } from '../sim/types';

/** What each session was called in a given season. */
export function sessionLabel(id: SessionId, year: number): string {
  switch (id) {
    case 'fp1':
      return 'Practice 1';
    case 'fp2':
      return 'Practice 2';
    case 'fp3':
      return 'Practice 3';
    case 'qualifying':
      return 'Qualifying';
    case 'sprintQualifying':
      return year === 2023 ? 'Sprint shootout' : 'Sprint qualifying';
    case 'sprint':
      return 'Sprint';
    case 'race':
      return 'Grand Prix';
  }
}

export const isPractice = (id: SessionId) => id === 'fp1' || id === 'fp2' || id === 'fp3';
export const isWatchable = (id: SessionId) => id === 'sprint' || id === 'race';
