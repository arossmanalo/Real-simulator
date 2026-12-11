import { Link } from 'react-router-dom';
import { getTrack } from '../../data/tracks';
import { DriverCell } from '../components/links';
import { isMine } from '../player';
import { useOpenGame } from '../store';

export function CalendarPage() {
  const game = useOpenGame();
  // Watch mode has no car of its own, so no You column.
  const hasCars = game.mode !== 'watch';
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{game.year} calendar</h1>
          <p className="meta">{game.calendar.length} rounds · {game.calendar.filter((r) => r.sprint).length} sprints</p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="timing">
          <thead>
            <tr>
              <th>Rd</th>
              <th>Grand Prix</th>
              <th>Circuit</th>
              <th>Format</th>
              <th>Pole</th>
              <th>Winner</th>
              {hasCars && <th className="r">You</th>}
            </tr>
          </thead>
          <tbody>
            {game.calendar.map((round) => {
              const result = game.results.find((r) => r.round === round.round);
              const winner = result?.race.entries[0];
              const pole = result?.qualifying.entries[0];
              const isNext = round.round === game.nextRound + 1;
              return (
                <tr key={round.round}>
                  <td className="pos">{round.round}</td>
                  <td>
                    <Link to={`/game/round/${round.round}`}>{round.name}</Link>
                    {isNext && <span className="highlight label" style={{ marginLeft: 'var(--s-2)' }}>Next</span>}
                  </td>
                  <td className="dim">{getTrack(round.trackId).name}</td>
                  <td className="dim">{round.sprint ? 'Sprint' : 'Standard'}</td>
                  <td>{pole ? <DriverCell game={game} id={pole.driverId} teamId={pole.teamId} /> : ''}</td>
                  <td>{winner ? <DriverCell game={game} id={winner.driverId} teamId={winner.teamId} /> : ''}</td>
                  {hasCars && (
                    <td className="r highlight">
                      {result?.race.entries
                        .filter((e) => isMine(game, e.driverId, e.teamId))
                        .map((e) => (e.status === 'dnf' ? 'Ret' : `P${e.position}`))
                        .join(' · ')}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
