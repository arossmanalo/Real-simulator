import { milestones, teammateHistory } from '../../sim/careerLegacy';
import type { Driver, GameState } from '../../sim/types';
import { DriverLink } from './links';

/** A player driver's milestones and their record against every teammate. */
export function LegacyPanel({ game, driver }: { game: GameState; driver: Driver }) {
  const reached = milestones(game, driver);
  const { records, complete } = teammateHistory(game, driver);
  const unreached = driver.status === 'retired' ? 'Not reached' : 'To come';

  return (
    <div className="stack" style={{ gap: 'var(--s-4)' }}>
      <ol className="milestones">
        {reached.map((m) => (
          <li key={m.label} className={m.year === null ? 'faint' : undefined}>
            <span>{m.label}</span>
            <span className="num">{m.year ?? unreached}</span>
          </li>
        ))}
      </ol>
      {records.length === 0 ? (
        <p className="faint">No races alongside a teammate yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="timing">
            <thead>
              <tr><th>Teammate</th><th className="r">Races</th><th className="r">Ahead</th><th className="r">Share</th></tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.driverId}>
                  <td><DriverLink game={game} id={r.driverId} /></td>
                  <td className="r num">{r.races}</td>
                  <td className="r num">{r.ahead}</td>
                  <td className={`r num ${r.ahead * 2 > r.races ? 'gain' : r.ahead * 2 < r.races ? 'loss' : ''}`}>
                    {Math.round((r.ahead / r.races) * 100)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="faint note">
        Head-to-heads count every race you and that teammate started together; one where a place was given up on team
        orders is left out.{complete ? '' : ' Seasons played before this version of the game kept no head-to-heads.'}
      </p>
    </div>
  );
}
