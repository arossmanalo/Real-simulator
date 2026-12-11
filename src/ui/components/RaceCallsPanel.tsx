import { setRaceCall } from '../../sim/manager';
import { DEFAULT_RACE_CALL, PACE_PLANS, STOP_PLANS } from '../../sim/player';
import type { GameState, PacePlan, StopPlan } from '../../sim/types';
import { useGame } from '../store';
import { DriverLink } from './links';

const PACE_LABELS: Record<PacePlan, string> = {
  push: 'Push',
  balanced: 'Balanced',
  conserve: 'Conserve',
};

const PACE_HINTS: Record<PacePlan, string> = {
  push: 'Faster, with more tyre wear and more risk.',
  balanced: 'The engineers\' default.',
  conserve: 'Slower, kinder to the tyres and the engine.',
};

const STOP_LABELS: Record<StopPlan, string> = {
  auto: 'Engineers decide',
  one: 'One stop',
  two: 'Two stops',
};

/** The pace and pit-stop selects for one car. */
export function RaceCallFields({ game, id }: { game: GameState; id: string }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const call = game.raceCalls[id] ?? DEFAULT_RACE_CALL;
  return (
    <>
      <label className="field">
        <span>Pace</span>
        <select
          value={call.pace}
          disabled={busy}
          onChange={(e) => {
            const pace = PACE_PLANS.find((p) => p === e.target.value) ?? 'balanced';
            void act((draft) => setRaceCall(draft, id, { ...call, pace }));
          }}
        >
          {PACE_PLANS.map((p) => <option key={p} value={p}>{PACE_LABELS[p]}</option>)}
        </select>
        <span className="field-hint">{PACE_HINTS[call.pace]}</span>
      </label>
      <label className="field">
        <span>Pit stops</span>
        <select
          value={call.stops}
          disabled={busy}
          onChange={(e) => {
            const stops = STOP_PLANS.find((p) => p === e.target.value) ?? 'auto';
            void act((draft) => setRaceCall(draft, id, { ...call, stops }));
          }}
        >
          {STOP_PLANS.map((p) => <option key={p} value={p}>{STOP_LABELS[p]}</option>)}
        </select>
      </label>
    </>
  );
}

/** Standing race instructions for the player's cars; they apply to every race until changed. */
export function RaceCallsPanel({ game, driverIds }: { game: GameState; driverIds: string[] }) {
  if (driverIds.length === 0) return <p className="dim">No race seat right now, so there is nothing to instruct.</p>;

  return (
    <div className="stack" style={{ gap: 'var(--s-3)' }}>
      {driverIds.map((id) => (
        <div key={id} className="stack" style={{ gap: 'var(--s-2)' }}>
          <p><DriverLink game={game} id={id} /></p>
          <div className="plan-grid">
            <RaceCallFields game={game} id={id} />
          </div>
        </div>
      ))}
      <p className="faint" style={{ fontSize: 'var(--text-sm)' }}>
        Instructions stay in place for every race until you change them. Rain still sends everyone onto wet tyres.
      </p>
    </div>
  );
}
