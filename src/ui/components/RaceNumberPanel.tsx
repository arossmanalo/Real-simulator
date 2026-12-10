import { useState } from 'react';
import { activeContracts } from '../../sim/entrants';
import {
  canChooseNumberOne,
  careerNumberProblem,
  MAX_NUMBER,
  MIN_NUMBER,
  numbersLocked,
  raceNumber,
  setCareerNumber,
  setRunsNumberOne,
} from '../../sim/numbers';
import type { CareerState, GameState } from '../../sim/types';
import { useGame } from '../store';
import { RaceNumber } from './RaceNumber';

/** The player's race number: change it before round 1, and take or refuse number 1 as champion. */
export function RaceNumberPanel({ game, career }: { game: GameState; career: CareerState }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const [draft, setDraft] = useState('');
  const driver = game.drivers[career.driverId];
  if (!driver) return null;

  const shown = raceNumber(game, driver.id);
  const teamId = activeContracts(game).find((c) => c.driverId === driver.id)?.teamId ?? null;
  const locked = numbersLocked(game);
  const wanted = draft.trim() === '' ? null : Number(draft);
  const problem = wanted === null ? null : careerNumberProblem(game, wanted);
  const champion = canChooseNumberOne(game);
  const runsOne = game.numberOne === driver.id;

  return (
    <section aria-labelledby="race-number-title">
      <h2 id="race-number-title">Race number</h2>
      <div className="number-pick">
        <RaceNumber game={game} number={shown} teamId={teamId} size="hero" />
        <div className="stack" style={{ gap: 'var(--s-3)' }}>
          {champion && (
            <div className="number-one">
              <p>
                <strong>You are the champion.</strong> Race with number 1 this season, or keep your own number {driver.number}?
              </p>
              <div className="button-row">
                <button
                  className={runsOne ? 'primary' : undefined}
                  aria-pressed={runsOne}
                  disabled={busy}
                  onClick={() => void act((d) => setRunsNumberOne(d, true))}
                >
                  Run number 1
                </button>
                <button
                  className={runsOne ? undefined : 'primary'}
                  aria-pressed={!runsOne}
                  disabled={busy}
                  onClick={() => void act((d) => setRunsNumberOne(d, false))}
                >
                  Keep number {driver.number}
                </button>
              </div>
            </div>
          )}
          {locked ? (
            <p className="dim">Numbers are fixed for the season. You can change yours before round 1 next year.</p>
          ) : (
            <form
              className="toolbar"
              onSubmit={(event) => {
                event.preventDefault();
                if (wanted === null || problem) return;
                void act((d) => setCareerNumber(d, wanted)).then(() => setDraft(''));
              }}
            >
              <label className="field">
                <span>New number ({MIN_NUMBER}–{MAX_NUMBER})</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={MIN_NUMBER}
                  max={MAX_NUMBER}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </label>
              <button type="submit" disabled={busy || wanted === null || problem !== null}>
                Change number
              </button>
            </form>
          )}
          {problem && <p className="loss" role="alert">{problem}</p>}
        </div>
      </div>
    </section>
  );
}
