import { useEffect, useState } from 'react';
import type { GameState, RaceRecord } from '../../sim/types';
import { DriverCell } from './links';

const SPEEDS = [1, 3, 8] as const;
const STATUS_LABEL = { green: 'Green flag', safetyCar: 'Safety car', virtualSafetyCar: 'Virtual safety car' };

interface LiveOptions {
  /** Ends the live view and reveals the result. */
  onReveal: () => void;
}

/**
 * Plays a race lap by lap as a timing tower. With `live`, the race is being
 * watched for the first time: it starts on its own and offers to reveal the
 * full result.
 */
export function LivePlayback({ game, record, live }: { game: GameState; record: RaceRecord; live?: LiveOptions }) {
  const [lap, setLap] = useState(0);
  const [playing, setPlaying] = useState(live !== undefined);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(3);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setLap((current) => {
        if (current >= record.laps) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 1000 / speed);
    return () => clearInterval(timer);
  }, [playing, speed, record.laps]);

  const teamOf = new Map(record.entries.map((e) => [e.driverId, e.teamId]));
  const snapshot = lap === 0 ? null : record.lapChart[lap - 1];
  const previous = lap <= 1 ? null : record.lapChart[lap - 2];
  const gridOrder = [...record.entries].sort((a, b) => a.grid - b.grid).map((e) => e.driverId);
  const order = snapshot?.order ?? gridOrder;
  const retired = record.entries.filter((e) => !order.includes(e.driverId)).map((e) => e.driverId);
  const recentEvents = record.events
    .filter((e) => e.lap <= lap && e.kind !== 'overtake' && e.kind !== 'pit')
    .slice(-6)
    .reverse();
  const lapEvents = record.events.filter((e) => e.lap === lap && (e.kind === 'overtake' || e.kind === 'pit'));

  const intervals = order.map((_, i) => {
    if (!snapshot || i === 0) return null;
    return (snapshot.gaps[i] ?? 0) - (snapshot.gaps[i - 1] ?? 0);
  });

  return (
    <div className="split">
      <div>
        <div className="toolbar" style={{ marginBottom: 'var(--s-3)' }}>
          <button className="primary" onClick={() => (lap >= record.laps ? (setLap(0), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? 'Pause' : lap >= record.laps ? 'Replay' : 'Play'}
          </button>
          <div className="segmented" role="group" aria-label="Playback speed">
            {SPEEDS.map((s) => (
              <button key={s} aria-pressed={speed === s} onClick={() => setSpeed(s)}>
                {s} lap{s > 1 ? 's' : ''}/s
              </button>
            ))}
          </div>
          {live && (
            <button className={lap >= record.laps ? 'primary' : undefined} onClick={live.onReveal}>
              {lap >= record.laps ? 'See full result' : 'Skip to result'}
            </button>
          )}
          <label className="field" style={{ flex: '1 1 200px' }}>
            <span>Lap {lap} of {record.laps}</span>
            <input
              type="range"
              min={0}
              max={record.laps}
              value={lap}
              onChange={(e) => {
                setPlaying(false);
                setLap(Number(e.target.value));
              }}
            />
          </label>
        </div>
        <p className="label" style={{ marginBottom: 'var(--s-2)' }}>
          {lap === 0 ? 'Starting grid' : STATUS_LABEL[snapshot?.status ?? 'green']}
          {snapshot?.weather === 'wet' ? ' · Wet' : ''}
        </p>
        <div className="table-wrap">
          <table className="timing">
            <thead>
              <tr>
                <th>Pos</th>
                <th>Driver</th>
                <th className="r">Gap</th>
                <th className="r">Interval</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {order.map((id, i) => {
                const was = previous ? previous.order.indexOf(id) : -1;
                const moved = was === -1 ? 0 : was - i;
                return (
                  <tr key={id}>
                    <td className="pos">{i + 1}</td>
                    <td><DriverCell game={game} id={id} teamId={teamOf.get(id) ?? null} /></td>
                    <td className="r">{snapshot ? (i === 0 ? 'Leader' : `+${(snapshot.gaps[i] ?? 0).toFixed(1)}`) : ''}</td>
                    <td className="r dim">{intervals[i] === null || intervals[i] === undefined ? '' : `+${intervals[i]?.toFixed(1)}`}</td>
                    <td className={moved > 0 ? 'gain' : moved < 0 ? 'loss' : ''}>
                      {moved > 0 ? `▲${moved}` : moved < 0 ? `▼${-moved}` : ''}
                    </td>
                  </tr>
                );
              })}
              {retired.map((id) => (
                <tr key={id} className="out">
                  <td className="pos">Out</td>
                  <td><DriverCell game={game} id={id} teamId={teamOf.get(id) ?? null} /></td>
                  <td colSpan={3} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <aside className="stack" aria-live="polite">
        <div>
          <h3 style={{ marginBottom: 'var(--s-2)' }}>This lap</h3>
          {lapEvents.length === 0 ? (
            <p className="faint">{lap === 0 ? 'Press play to start the race.' : 'No passes or stops.'}</p>
          ) : (
            <ul className="feed">
              {lapEvents.map((e, i) => (
                <li key={i}><span className="kind">{e.kind}</span><span>{e.text}</span></li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 style={{ marginBottom: 'var(--s-2)' }}>Race control</h3>
          <ul className="feed">
            {recentEvents.map((e, i) => (
              <li key={i}><span className="kind">Lap {e.lap}</span><span>{e.text}</span></li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
