import { useState } from 'react';
import { getTrack } from '../../data/tracks';
import { isSeasonComplete } from '../../sim/season';
import type { SeasonSummary } from '../../sim/types';
import { DriverCell, DriverLink, TeamMark } from '../components/links';
import { useOpenGame } from '../store';

function SeasonDetail({ summary }: { summary: SeasonSummary }) {
  const game = useOpenGame();
  return (
    <div className="split">
      <section>
        <h3 style={{ marginBottom: 'var(--s-2)' }}>Drivers' championship</h3>
        <div className="table-wrap">
          <table className="timing">
            <tbody>
              {summary.driverStandings.slice(0, 10).map((row, i) => (
                <tr key={row.id}>
                  <td className="pos">{i + 1}</td>
                  <td><DriverCell game={game} id={row.id} teamId={row.teamId} /></td>
                  <td className="dim">{row.teamId ? summary.teamNames[row.teamId] : ''}</td>
                  <td className="r">{row.wins ? `${row.wins} wins` : ''}</td>
                  <td className="r"><strong>{row.points}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 style={{ margin: 'var(--s-6) 0 var(--s-2)' }}>Constructors</h3>
        <div className="table-wrap">
          <table className="timing">
            <tbody>
              {summary.constructorStandings.map((row, i) => (
                <tr key={row.id}>
                  <td className="pos">{i + 1}</td>
                  <td><TeamMark game={game} teamId={row.id} />{summary.teamNames[row.id] ?? row.id}</td>
                  <td className="r"><strong>{row.points}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h3 style={{ marginBottom: 'var(--s-2)' }}>Race winners</h3>
        <div className="table-wrap">
          <table className="timing">
            <tbody>
              {summary.winners.map((w) => (
                <tr key={w.round}>
                  <td className="pos">{w.round}</td>
                  <td className="dim" title={getTrack(w.trackId).name}>{w.name.replace(' Grand Prix', '')}</td>
                  <td><DriverCell game={game} id={w.driverId} teamId={w.teamId} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function HistoryPage() {
  const game = useOpenGame();
  const seasons = [...game.history].reverse();
  const [year, setYear] = useState<number | null>(null);
  const selected = seasons.find((s) => s.year === year) ?? seasons[0];

  if (seasons.length === 0) {
    return (
      <>
        <h1 style={{ marginBottom: 'var(--s-3)' }}>History</h1>
        <p className="empty">
          {isSeasonComplete(game)
            ? `The ${game.year} season is complete. Start the ${game.year + 1} season and it is filed here.`
            : `Finished seasons appear here. This save started in ${game.startYear}; finish it to begin the record book.`}
        </p>
      </>
    );
  }

  return (
    <div className="stack">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Champions</h1>
          <p className="meta">Since {game.startYear}</p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="timing">
          <thead>
            <tr>
              <th>Year</th>
              <th>Drivers' champion</th>
              <th className="r">Pts</th>
              <th>Constructors' champion</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {seasons.map((s) => {
              const champion = s.driverStandings[0];
              const team = s.constructorStandings[0];
              return (
                <tr key={s.year}>
                  <td>{s.year}</td>
                  <td>{champion && <><TeamMark game={game} teamId={champion.teamId} /><DriverLink game={game} id={champion.id} /></>}</td>
                  <td className="r">{champion?.points}</td>
                  <td>{team && <><TeamMark game={game} teamId={team.id} />{s.teamNames[team.id]}</>}</td>
                  <td className="r">
                    <button className="ghost" aria-pressed={selected?.year === s.year} onClick={() => setYear(s.year)}>
                      Details
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {selected && (
        <section>
          <h2 style={{ marginBottom: 'var(--s-4)' }}>{selected.year} season</h2>
          <SeasonDetail summary={selected} />
        </section>
      )}
    </div>
  );
}
