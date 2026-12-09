/**
 * Plays many seasons in a row and prints how the world drifts: champions,
 * pecking order, market activity and grid make-up. Fails loudly if a team
 * ever starts a season without two drivers.
 * Usage: npm run longrun -- <startYear> <seasons> [seed]
 */
import { currentEntrants } from '../src/sim/entrants';
import { createNewGame } from '../src/sim/newGame';
import { startNextSeason } from '../src/sim/offseason';
import { ageInSeason, overall } from '../src/sim/ratings';
import { playRestOfSeason } from '../src/sim/season';
import type { GameState, NewsItem } from '../src/sim/types';

const startYear = Number(process.argv[2] ?? 2014);
const seasons = Number(process.argv[3] ?? 12);
const seed = process.argv[4] ?? 'longrun';

function checkGrid(state: GameState): void {
  const entrants = currentEntrants(state);
  const perTeam = new Map<string, number>();
  for (const e of entrants) perTeam.set(e.team.id, (perTeam.get(e.team.id) ?? 0) + 1);
  const activeTeams = Object.values(state.teams).filter((t) => t.active).length;
  const ids = entrants.map((e) => e.driver.id);
  const shortTeams = [...perTeam].filter(([, count]) => count !== 2);
  if (shortTeams.length > 0 || perTeam.size !== activeTeams || new Set(ids).size !== ids.length) {
    throw new Error(`Grid invariant broken in ${state.year}: ${JSON.stringify(shortTeams)}`);
  }
}

const count = (news: NewsItem[], kind: NewsItem['kind']) => news.filter((n) => n.kind === kind).length;

let state = createNewGame({ startYear, seedText: seed, name: 'longrun', id: 'longrun', createdAt: '' });
for (let i = 0; i < seasons; i++) {
  checkGrid(state);
  const entrants = currentEntrants(state);
  const seasonNewsStart = state.news.length;
  state = playRestOfSeason(state);
  const seasonNews = state.news.slice(seasonNewsStart);
  const winterNewsStart = state.news.length;
  state = startNextSeason(state);
  const winterNews = state.news.slice(winterNewsStart);

  const summary = state.history[state.history.length - 1];
  if (!summary) throw new Error('Season summary missing');
  const champion = summary.driverStandings[0];
  const podium = summary.constructorStandings.slice(0, 3).map((r) => r.id).join(' > ');
  const winners = new Set(summary.winners.map((w) => w.driverId)).size;
  const fictional = entrants.filter((e) => !e.driver.isReal).length;
  const averageAge = entrants.reduce((s, e) => s + ageInSeason(e.driver, summary.year), 0) / entrants.length;

  console.log(
    [
      `${summary.year}: champion ${champion?.id} (${champion?.teamId})`,
      `constructors ${podium}`,
      `${winners} winners`,
      `mid-season drops ${count(seasonNews, 'drop')}`,
      `winter: transfers ${count(winterNews, 'transfer')}, renewals ${count(winterNews, 'contract')},`,
      `debuts ${count(winterNews, 'rookie')}, retirements ${count(winterNews, 'retirement')}`,
      `grid: ${fictional} fictional, average age ${averageAge.toFixed(1)}`,
    ].join(' | '),
  );
}

console.log(`\nGrid for ${state.year}:`);
for (const e of currentEntrants(state)) {
  const name = `${e.driver.firstName} ${e.driver.lastName}`;
  const origin = e.driver.isReal ? 'real' : 'generated';
  console.log(
    `  ${e.team.shortName.padEnd(14)} ${name.padEnd(26)} ${origin.padEnd(9)} ` +
      `age ${ageInSeason(e.driver, state.year)}, overall ${overall(e.driver)}`,
  );
}
