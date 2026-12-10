import { getTrack } from '../../data/tracks';
import { carScore } from '../../sim/performance';
import type { GameState, TrackWeights } from '../../sim/types';
import { TeamLink } from './links';
import { TeamEmblem } from './TeamEmblem';

const WEIGHT_LABELS = {
  power: 'Engine power',
  drag: 'Top speed',
  highSpeed: 'Fast corners',
  lowSpeed: 'Slow corners',
  traction: 'Traction',
} as const;

const WEIGHT_KEYS: (keyof TrackWeights)[] = ['power', 'drag', 'highSpeed', 'lowSpeed', 'traction'];

/** What a circuit rewards, and which cars suit it best right now. */
export function TrackProfile({ game, trackId }: { game: GameState; trackId: string }) {
  const track = getTrack(trackId);
  const weights = WEIGHT_KEYS.map((key) => [key, track.weights[key]] as const);
  const total = weights.reduce((s, [, w]) => s + w, 0);
  const fit = Object.values(game.teams)
    .filter((t) => t.active)
    .map((team) => {
      const engine = game.engines[team.engineId];
      return { team, score: engine ? carScore(team.car, engine, track) : 0 };
    })
    .sort((a, b) => b.score - a.score);

  return (
    <div className="split" style={{ gap: 'var(--s-6)' }}>
      <div className="stack" style={{ gap: 'var(--s-2)' }}>
        <p className="label">What matters here</p>
        {weights.map(([key, w]) => (
          <div className="bar-row" key={key}>
            <span className="dim">{WEIGHT_LABELS[key]}</span>
            <span className="bar"><span style={{ width: `${(w / total) * 100 * 2.2}%` }} /></span>
            <span className="num faint r">{Math.round((w / total) * 100)}%</span>
          </div>
        ))}
        <p className="faint" style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--s-2)' }}>
          {track.laps} laps · overtaking {track.overtaking > 0.6 ? 'easy' : track.overtaking > 0.35 ? 'possible' : 'hard'} ·
          tyre wear {track.tyreWear > 0.65 ? 'high' : track.tyreWear > 0.4 ? 'medium' : 'low'} ·
          rain {Math.round(track.rainChance * 100)}%{track.street ? ' · street circuit' : ''}
        </p>
      </div>
      <div>
        <p className="label" style={{ marginBottom: 'var(--s-2)' }}>Car fit for this track</p>
        <table className="timing">
          <tbody>
            {fit.map(({ team, score }, i) => (
              <tr key={team.id}>
                <td className="pos">{i + 1}</td>
                <td><TeamEmblem game={game} teamId={team.id} /><TeamLink game={game} id={team.id} /></td>
                <td className="r num">{score.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
