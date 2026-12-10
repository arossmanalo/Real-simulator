import {
  canRaceInF1,
  feederRoundCount,
  feederStandings,
  SERIES_NAMES,
  SUPERLICENCE_REQUIRED,
  superlicencePoints,
} from '../../sim/feeder';
import type { CareerState, GameState } from '../../sim/types';
import { ordinal } from '../format';

const STANDINGS_SHOWN = 10;

/** The career driver's feeder season, standings and superlicence. */
export function FeederPanel({ game, career }: { game: GameState; career: CareerState }) {
  const season = career.feeder && career.feeder.year === game.year ? career.feeder : null;
  const history = career.feederHistory ?? [];
  if (!season && history.length === 0) return null;

  const licence = superlicencePoints(game, career, true);
  const eligible = canRaceInF1(game, true);
  const standings = season ? feederStandings(season) : [];
  const ownIndex = standings.findIndex((e) => e.id === career.driverId);
  const shown = standings.slice(0, STANDINGS_SHOWN);
  const own = standings[ownIndex];
  const results = season ? season.results.map((r) => (r === 0 ? 'Ret' : `P${r}`)).join(', ') : '';

  return (
    <section>
      <h2>Junior series</h2>
      {season && (
        <>
          <p style={{ maxWidth: '70ch' }}>
            {SERIES_NAMES[season.series]} {season.year}:{' '}
            <strong>{ownIndex >= 0 && (own?.points ?? 0) > 0 ? ordinal(ownIndex + 1) : '–'}</strong> of {standings.length} with{' '}
            <strong className="num">{own?.points ?? 0}</strong> points after {season.results.length} of{' '}
            {feederRoundCount(game.calendar.length)} rounds.
            {results && <span className="dim"> Results: {results}.</span>}
          </p>
          <div className="table-wrap" style={{ marginTop: 'var(--s-3)', maxWidth: 420 }}>
            <table className="timing">
              <thead><tr><th className="r">Pos</th><th>Driver</th><th className="r">Pts</th></tr></thead>
              <tbody>
                {shown.map((e, i) => (
                  <tr key={e.id} className={e.id === career.driverId ? 'mine' : undefined}>
                    <td className="r num">{i + 1}</td>
                    <td>{e.name}</td>
                    <td className="r num">{e.points}</td>
                  </tr>
                ))}
                {ownIndex >= STANDINGS_SHOWN && own && (
                  <tr className="mine">
                    <td className="r num">{ownIndex + 1}</td>
                    <td>{own.name}</td>
                    <td className="r num">{own.points}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p style={{ marginTop: 'var(--s-3)', maxWidth: '70ch' }}>
        Superlicence: <strong className={`num ${eligible ? 'gain' : ''}`}>{licence}</strong>
        <span className="dim">
          {' '}/ {SUPERLICENCE_REQUIRED} points{eligible ? ', enough for an F1 race seat' : ', not yet enough for an F1 race seat'}.
          A top-three F2 finish earns all {SUPERLICENCE_REQUIRED}; F3 pays up to 30. Points count for three seasons, and
          the season under way counts at its current standing. A top-five F3 finish moves you up to F2.
        </span>
      </p>
      {history.length > 0 && (
        <p className="dim" style={{ marginTop: 'var(--s-2)' }}>
          Past seasons: {history.map((r) => `${r.year} ${SERIES_NAMES[r.series]} ${ordinal(r.position)}`).join(', ')}.
        </p>
      )}
    </section>
  );
}
