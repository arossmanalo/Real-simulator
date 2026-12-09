import type { GameState, NewsKind } from './types';

export function addNews(
  state: GameState,
  kind: NewsKind,
  text: string,
  driverIds: string[] = [],
  teamIds: string[] = [],
): void {
  state.news.push({
    id: state.nextNewsId++,
    year: state.year,
    round: state.nextRound,
    kind,
    text,
    driverIds,
    teamIds,
  });
}

export function driverName(state: GameState, driverId: string): string {
  const driver = state.drivers[driverId];
  return driver ? `${driver.firstName} ${driver.lastName}` : driverId;
}

export function teamName(state: GameState, teamId: string): string {
  return state.teams[teamId]?.shortName ?? teamId;
}
