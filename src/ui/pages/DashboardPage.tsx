import { Link } from 'react-router-dom';
import { getTrack } from '../../data/tracks';
import { constructorStandings, driverStandings } from '../../sim/standings';
import { DriverCell, TeamLink, TeamMark } from '../components/links';
import { NewsFeed } from '../components/NewsFeed';
import { TitleClinch } from '../components/TitleClinch';
import { TrackProfile } from '../components/TrackProfile';
import { useOpenGame } from '../store';

export function DashboardPage() {
  const game = useOpenGame();
  const next = game.calendar[game.nextRound];
  const last = game.results[game.results.length - 1];
  const lastRound = last ? game.calendar.find((r) => r.round === last.round) : undefined;
  const drivers = driverStandings(game.results).slice(0, 10);
  const constructors = constructorStandings(game.results).slice(0, 6);
  const teamOf = new Map<string, string>();
  for (const w of game.results) for (const e of w.race.entries) teamOf.set(e.driverId, e.teamId);

  return (
    <div className="split">
      <div className="stack">
        <TitleClinch game={game} />
        {next ? (
          <section>
            <p className="label">Next up · Round {next.round}{next.sprint ? ' · Sprint weekend' : ''}</p>
            <h1>{next.name}</h1>
            <p className="dim">{getTrack(next.trackId).name}</p>
            <div style={{ marginTop: 'var(--s-4)' }}>
              <TrackProfile game={game} trackId={next.trackId} />
            </div>
          </section>
        ) : (
          <section>
            <p className="label">Season complete</p>
            <h1>{game.year} is in the books</h1>
            <p className="dim">Start the next season from the bar above to run the winter: contracts, retirements, upgrades and rookies.</p>
          </section>
        )}

        {last && lastRound && (
          <section>
            <div className="section-title">
              <h2>Last race: {lastRound.name}</h2>
              <Link to={`/game/round/${last.round}`}>Full weekend</Link>
            </div>
            <ol className="feed" style={{ listStyle: 'none' }}>
              {last.race.entries.slice(0, 3).map((e) => (
                <li key={e.driverId}>
                  <span className="kind">P{e.position}</span>
                  <span><DriverCell game={game} id={e.driverId} teamId={e.teamId} /></span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section>
          <div className="section-title">
            <h2>Latest news</h2>
            <Link to="/game/news">All news</Link>
          </div>
          <NewsFeed game={game} items={game.news.slice(-10).reverse()} />
        </section>
      </div>

      <aside className="stack">
        <section>
          <div className="section-title">
            <h3>Drivers</h3>
            <Link to="/game/standings">Standings</Link>
          </div>
          {drivers.length === 0 ? (
            <p className="faint">No races yet this season.</p>
          ) : (
            <table className="timing">
              <tbody>
                {drivers.map((row, i) => (
                  <tr key={row.id}>
                    <td className="pos">{i + 1}</td>
                    <td><DriverCell game={game} id={row.id} teamId={teamOf.get(row.id) ?? null} /></td>
                    <td className="r">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        {constructors.length > 0 && (
          <section>
            <h3 style={{ marginBottom: 'var(--s-3)' }}>Constructors</h3>
            <table className="timing">
              <tbody>
                {constructors.map((row, i) => (
                  <tr key={row.id}>
                    <td className="pos">{i + 1}</td>
                    <td><TeamMark game={game} teamId={row.id} /><TeamLink game={game} id={row.id} /></td>
                    <td className="r">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </aside>
    </div>
  );
}
