/**
 * Simulates many first seasons from a start year and prints how realistic
 * the results look. Usage: npm run calibrate -- 2014 40
 */
import { startableYears } from '../src/data/seasons';
import { createNewGame } from '../src/sim/newGame';
import { playRestOfSeason } from '../src/sim/season';
import { constructorStandings, driverStandings } from '../src/sim/standings';

const years = process.argv[2] ? [Number(process.argv[2])] : startableYears();
const seasons = Number(process.argv[3] ?? 30);

const pct = (n: number) => `${(n * 100).toFixed(0)}%`;
const avg = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);

for (const year of years) {
  const winsByTeam = new Map<string, number>();
  const titlesByDriver = new Map<string, number>();
  const constructorPositions = new Map<string, number[]>();
  const trackWinners = new Map<string, Map<string, number>>();
  const distinctWinners: number[] = [];
  const championMargins: number[] = [];
  let races = 0;
  let poleWins = 0;
  let dnfs = 0;
  let overtakes = 0;
  let safetyCars = 0;
  let wetRaces = 0;

  for (let s = 0; s < seasons; s++) {
    const state = playRestOfSeason(
      createNewGame({ startYear: year, seedText: `cal-${year}-${s}`, name: 'cal', id: 'cal', createdAt: '' }),
    );
    const winners = new Set<string>();
    for (const w of state.results) {
      races++;
      const winner = w.race.entries[0];
      if (!winner) continue;
      winners.add(winner.driverId);
      winsByTeam.set(winner.teamId, (winsByTeam.get(winner.teamId) ?? 0) + 1);
      if (w.qualifying.entries[0]?.driverId === winner.driverId) poleWins++;
      dnfs += w.race.entries.filter((e) => e.status === 'dnf').length;
      overtakes += w.race.events.filter((e) => e.kind === 'overtake').length;
      safetyCars += w.race.events.filter((e) => e.kind === 'safetyCar').length;
      if (w.race.weather === 'wet') wetRaces++;
      const perTrack = trackWinners.get(w.trackId) ?? new Map<string, number>();
      perTrack.set(winner.teamId, (perTrack.get(winner.teamId) ?? 0) + 1);
      trackWinners.set(w.trackId, perTrack);
    }
    distinctWinners.push(winners.size);
    const drivers = driverStandings(state.results);
    const [first, second] = drivers;
    if (first) titlesByDriver.set(first.id, (titlesByDriver.get(first.id) ?? 0) + 1);
    if (first && second) championMargins.push(first.points - second.points);
    constructorStandings(state.results).forEach((row, i) => {
      const list = constructorPositions.get(row.id) ?? [];
      list.push(i + 1);
      constructorPositions.set(row.id, list);
    });
  }

  console.log(`\n=== ${year}: ${seasons} simulated seasons, ${races} races ===`);
  console.log('Race wins by team:');
  for (const [team, wins] of [...winsByTeam].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${team.padEnd(14)} ${pct(wins / races)}`);
  }
  console.log('Champions:', [...titlesByDriver].sort((a, b) => b[1] - a[1]).map(([d, n]) => `${d} ${n}`).join(', '));
  console.log('Average constructors position:');
  for (const [team, list] of [...constructorPositions].sort((a, b) => avg(a[1]) - avg(b[1]))) {
    console.log(`  ${team.padEnd(14)} ${avg(list).toFixed(1)}`);
  }
  console.log(`Different winners per season: ${avg(distinctWinners).toFixed(1)}`);
  console.log(`Pole converted to win: ${pct(poleWins / races)}`);
  console.log(`DNFs per race: ${(dnfs / races).toFixed(2)}`);
  console.log(`Overtakes per race: ${(overtakes / races).toFixed(1)}`);
  console.log(`Safety cars per race: ${(safetyCars / races).toFixed(2)}, wet races: ${pct(wetRaces / races)}`);
  console.log(`Champion's margin: ${avg(championMargins).toFixed(0)} points`);
  for (const trackId of ['monza', 'monaco', 'marina_bay', 'silverstone']) {
    const perTrack = trackWinners.get(trackId);
    if (!perTrack) continue;
    const total = [...perTrack.values()].reduce((a, b) => a + b, 0);
    const text = [...perTrack].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${pct(n / total)}`).join(', ');
    console.log(`  ${trackId}: ${text}`);
  }
}
