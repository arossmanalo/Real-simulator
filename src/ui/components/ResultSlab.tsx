import { driverStandings } from '../../sim/standings';
import type { GameState, RaceEntry, WeekendResult } from '../../sim/types';
import { ordinal } from '../format';
import { liveryFor, liveryStyle } from '../livery';
import { isMine } from '../player';
import { DriverLink, TeamMark } from './links';

function finishText(entry: RaceEntry): string {
  if (entry.status === 'dnf') {
    const why = entry.retirementReason ? ` (${entry.retirementReason.toLowerCase()})` : '';
    return `Retired after ${entry.lapsCompleted} laps${why}`;
  }
  const grid = entry.grid > 0 ? ` from ${entry.grid === 1 ? 'pole' : `P${entry.grid} on the grid`}` : '';
  const points = entry.points > 0 ? `, ${entry.points} point${entry.points === 1 ? '' : 's'}` : ', no points';
  return `P${entry.position}${grid}${points}`;
}

/** The Grand Prix result as a broadcast frame: the winner in their colours, the podium, and your race. */
export function ResultSlab({ game, result }: { game: GameState; result: WeekendResult }) {
  const [winner, second, third] = result.race.entries;
  if (!winner) return null;
  const winnerTeam = game.teams[winner.teamId];
  const upToHere = driverStandings(game.results.filter((r) => r.round <= result.round));
  const standing = (driverId: string) => {
    const index = upToHere.findIndex((row) => row.id === driverId);
    return index >= 0 ? ordinal(index + 1) : null;
  };
  const mine = result.race.entries.filter((e) => isMine(game, e.driverId, e.teamId));
  const grid = winner.grid > 0 ? (winner.grid === 1 ? 'from pole' : `from P${winner.grid} on the grid`) : '';

  return (
    <section className="result-slab" aria-labelledby="result-winner">
      <div className="result-winner" style={liveryStyle(liveryFor(winnerTeam?.colour))}>
        <p className="result-pos" aria-hidden="true">1</p>
        <div>
          <h2 id="result-winner">
            <span className="visually-hidden">Winner: </span>
            <DriverLink game={game} id={winner.driverId} />
          </h2>
          <p>
            {[winnerTeam?.shortName, grid, winner.fastestLap ? 'fastest lap' : ''].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
      <ol className="result-podium" start={2}>
        {[second, third].map((entry) => entry && (
          <li key={entry.driverId}>
            <span className="p" aria-hidden="true">{entry.position}</span>
            <TeamMark game={game} teamId={entry.teamId} />
            <span>
              <DriverLink game={game} id={entry.driverId} short />{' '}
              <span className="dim">· {game.teams[entry.teamId]?.shortName}</span>
            </span>
          </li>
        ))}
      </ol>
      {mine.length > 0 && (
        <div className="result-mine">
          <h3>{mine.length === 1 ? 'Your race' : 'Your cars'}</h3>
          {mine.map((entry) => {
            const now = standing(entry.driverId);
            return (
              <p key={entry.driverId}>
                {mine.length > 1 && <strong>{game.drivers[entry.driverId]?.lastName ?? entry.driverId}: </strong>}
                {finishText(entry)}
                {now ? ` · ${now} in the championship` : ''}
              </p>
            );
          })}
        </div>
      )}
    </section>
  );
}
