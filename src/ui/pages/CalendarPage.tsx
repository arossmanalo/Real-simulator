import { Link } from 'react-router-dom';
import { getTrack } from '../../data/tracks';
import { DriverCell } from '../components/links';
import { useOpenGame } from '../store';

export function CalendarPage() {
  const game = useOpenGame();
  return (
    <>
      <div className="page-head">
        <div>
          <p className="label">{game.calendar.length} rounds · {game.calendar.filter((r) => r.sprint).length} sprints</p>
          <h1>{game.year} calendar</h1>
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
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
