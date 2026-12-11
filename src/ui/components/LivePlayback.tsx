import { useEffect, useMemo, useRef, useState } from 'react';
import { getTrack } from '../../data/tracks';
import { battlesAt } from '../../sim/weekend/battles';
import type { GameState, RaceRecord } from '../../sim/types';
import { carsAt } from '../trackMap';
import { DriverCell } from './links';
import { TrackMap } from './TrackMap';
import { isMine, rowClass } from '../player';
import { isShortcutKey } from '../shortcuts';
import { waitingCallUp } from './RaceOnGuard';

/** Playback speeds in laps per second. */
const SPEEDS = [0.25, 1, 4] as const;
const SPEED_LABEL: Record<(typeof SPEEDS)[number], { name: string; rate: string }> = {
  0.25: { name: 'Slow', rate: '4 seconds a lap' },
  1: { name: 'Normal', rate: '1 lap a second' },
  4: { name: 'Fast', rate: '4 laps a second' },
};
const STATUS_LABEL = { green: 'Green flag', safetyCar: 'Safety car', virtualSafetyCar: 'Virtual safety car' };

interface LiveOptions {
  /** Ends the live view and reveals the result. */
  onReveal: () => void;
}

interface LivePlaybackProps {
  game: GameState;
  record: RaceRecord;
  trackId: string;
  /** Set when the race is being watched for the first time and its result is still hidden. */
  live?: LiveOptions;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Advances `progress` by real time while playing and stops at the flag.
 * With reduced motion it waits for the player to start, then jumps a whole
 * lap at a time instead of moving the cars smoothly.
 */
function usePlayback(laps: number, autoplay: boolean) {
  const [reducedMotion] = useState(prefersReducedMotion);
  const [progress, setProgress] = useState(0);
  const [wantsToPlay, setPlaying] = useState(autoplay && !reducedMotion);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const playing = wantsToPlay && progress < laps;

  useEffect(() => {
    if (!playing) return;
    if (reducedMotion) {
      const nextLap = () => setProgress((current) => Math.min(laps, Math.floor(current) + 1));
      const timer = setInterval(nextLap, 1000 / speed);
      return () => clearInterval(timer);
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const seconds = (now - last) / 1000;
      last = now;
      setProgress((current) => Math.min(laps, current + seconds * speed));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, laps, reducedMotion]);

  return { progress, setProgress, playing, setPlaying, speed, setSpeed };
}

/**
 * Plays a race lap by lap: cars move round the track map, the timing tower
 * updates at each line crossing and close fights are called out as battles.
 */
export function LivePlayback({ game, record, trackId, live }: LivePlaybackProps) {
  const { progress, setProgress, playing, setPlaying, speed, setSpeed } = usePlayback(record.laps, live !== undefined);
  const lap = Math.floor(progress);
  const finished = lap >= record.laps;
  const baseLapTime = getTrack(trackId).baseLapTime;

  const teamOf = useMemo(() => new Map(record.entries.map((e) => [e.driverId, e.teamId])), [record]);
  const gridOrder = useMemo(
    () => [...record.entries].sort((a, b) => a.grid - b.grid).map((e) => e.driverId),
    [record],
  );
  const battles = useMemo(() => battlesAt(record, lap), [record, lap]);

  const snapshot = lap === 0 ? null : record.lapChart[lap - 1];
  const previous = lap <= 1 ? null : record.lapChart[lap - 2];
  const order = snapshot?.order ?? gridOrder;
  const retired = record.entries.filter((e) => !order.includes(e.driverId)).map((e) => e.driverId);
  const recentEvents = record.events
    .filter((e) => e.lap <= lap && e.kind !== 'overtake' && e.kind !== 'pit')
    .slice(-6)
    .reverse();
  const lapEvents = record.events.filter((e) => e.lap === lap && (e.kind === 'overtake' || e.kind === 'pit'));
  const inBattle = new Set(battles.flatMap((b) => [b.ahead, b.behind]));
  const code = (id: string) => game.drivers[id]?.code ?? id;
  // Screen readers hear only battles that start this lap, not the whole list again every lap.
  const announcement = battles
    .filter((b) => b.laps === 1)
    .map((b) => `Battle for P${b.position}: ${code(b.behind)} on ${code(b.ahead)}`)
    .join('. ');
  // Leaders and the player's own cars always carry a label on the map.
  // The player's cars still running, so their place is readable without scanning the tower.
  const mine = order.flatMap((id, i) => (isMine(game, id, teamOf.get(id) ?? null) ? [{ id, i }] : []));
  const labelled = new Set([...order.slice(0, 3), ...record.entries.filter((e) => isMine(game, e.driverId, e.teamId)).map((e) => e.driverId)]);

  const step = () => {
    setPlaying(false);
    setProgress(Math.min(record.laps, lap + 1));
  };
  const togglePlay = () => {
    if (finished) {
      setProgress(0);
      setPlaying(true);
    } else setPlaying(!playing);
  };

  // Space plays and pauses, the arrow keys step a lap; a focused button, link or disclosure keeps Space for itself.
  const back = () => {
    setPlaying(false);
    setProgress(Math.max(0, Math.ceil(progress) - 1));
  };
  const keys = useRef({ togglePlay, step, back });
  useEffect(() => {
    keys.current = { togglePlay, step, back };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isShortcutKey(event)) return;
      const onControl = event.target instanceof Element && event.target.closest('button, a, summary') !== null;
      if (event.key === ' ' && !onControl) {
        event.preventDefault();
        keys.current.togglePlay();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        keys.current.step();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        keys.current.back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="live">
      <div className="toolbar">
        <button
          // A waiting call-up owns the amber, in the top bar.
          className={waitingCallUp(game) ? undefined : 'primary'}
          onClick={togglePlay}
        >
          {playing ? 'Pause' : finished ? 'Replay' : progress === 0 ? 'Start' : 'Resume'}
        </button>
        <button disabled={finished} onClick={step}>Next lap</button>
        <div className="segmented" role="group" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button key={s} aria-pressed={speed === s} title={SPEED_LABEL[s].rate} onClick={() => setSpeed(s)}>
              {SPEED_LABEL[s].name}
            </button>
          ))}
        </div>
        {live && (
          <button className={finished ? 'primary' : undefined} onClick={live.onReveal}>
            {finished ? 'See full result' : 'Skip to result'}
          </button>
        )}
        <p className="toolbar-keys faint" aria-hidden="true">
          <kbd>Space</kbd> play or pause · <kbd>←</kbd> <kbd>→</kbd> lap
        </p>
        <label className="field live-scrub">
          <span>Lap {Math.min(record.laps, lap + 1)} of {record.laps}{finished ? ' · Chequered flag' : ''}</span>
          <input
            type="range"
            min={0}
            max={record.laps}
            value={lap}
            onChange={(e) => {
              setPlaying(false);
              setProgress(Number(e.target.value));
            }}
          />
        </label>
      </div>

      <div className="live-grid">
        <div className="stack">
          <p className="label">
            {lap === 0 ? 'Starting grid' : STATUS_LABEL[snapshot?.status ?? 'green']}
            {snapshot?.weather === 'wet' ? ' · Wet' : ''}
          </p>
          <TrackMap
            game={game}
            trackId={trackId}
            cars={carsAt(record, progress, baseLapTime)}
            teamOf={teamOf}
            highlighted={inBattle}
            labelled={labelled}
          />
          <p className="visually-hidden" aria-live="polite">{announcement}</p>
          <section className={`battles${battles.length > 0 ? ' active' : ''}`}>
            <h3>On-track battles</h3>
            {battles.length === 0 ? (
              <p className="faint">{lap === 0 ? 'Battles show here once the race is under way.' : 'Nobody within a second of the car ahead.'}</p>
            ) : (
              <ul className="feed">
                {battles.map((b) => (
                  <li key={`${b.ahead}-${b.behind}`}>
                    <span className="kind">{b.laps === 1 ? 'New' : `${b.laps} laps`}</span>
                    <span>
                      Battle for P{b.position}: {code(b.behind)} is {b.gap.toFixed(1)}s behind {code(b.ahead)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="table-wrap">
          {mine.length > 0 && (
            <p className="live-mine">
              {mine.map(({ id, i }, n) => (
                <span key={id}>
                  {n > 0 && ' · '}
                  {mine.length > 1 ? `${game.drivers[id]?.lastName ?? id} ` : 'You '}
                  <strong>P{i + 1}</strong>
                  {snapshot && i > 0 && <span className="dim"> +{(snapshot.gaps[i] ?? 0).toFixed(1)}s</span>}
                </span>
              ))}
            </p>
          )}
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
                const interval = snapshot && i > 0 ? (snapshot.gaps[i] ?? 0) - (snapshot.gaps[i - 1] ?? 0) : null;
                return (
                  <tr key={id} className={rowClass(game, id, teamOf.get(id) ?? null, inBattle.has(id) ? 'battling' : undefined)}>
                    <td className="pos">{i + 1}</td>
                    <td><DriverCell game={game} id={id} teamId={teamOf.get(id) ?? null} /></td>
                    <td className="r">{snapshot ? (i === 0 ? 'Leader' : `+${(snapshot.gaps[i] ?? 0).toFixed(1)}`) : ''}</td>
                    <td className="r dim">{interval === null ? '' : `+${interval.toFixed(1)}`}</td>
                    <td className={moved > 0 ? 'gain' : moved < 0 ? 'loss' : ''}>
                      {moved > 0 ? `▲${moved}` : moved < 0 ? `▼${-moved}` : ''}
                    </td>
                  </tr>
                );
              })}
              {retired.map((id) => (
                <tr key={id} className={rowClass(game, id, teamOf.get(id) ?? null, 'out')}>
                  <td className="pos">Out</td>
                  <td><DriverCell game={game} id={id} teamId={teamOf.get(id) ?? null} /></td>
                  <td colSpan={3} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="split">
        <section>
          <h3 style={{ marginBottom: 'var(--s-2)' }}>This lap</h3>
          {lapEvents.length === 0 ? (
            <p className="faint">{lap === 0 ? 'Press start for lights out.' : 'No passes or stops.'}</p>
          ) : (
            <ul className="feed">
              {lapEvents.map((e, i) => (
                <li key={i}><span className="kind">{e.kind}</span><span>{e.text}</span></li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h3 style={{ marginBottom: 'var(--s-2)' }}>Race control</h3>
          <ul className="feed">
            {recentEvents.map((e, i) => (
              <li key={i}><span className="kind">Lap {e.lap}</span><span>{e.text}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
