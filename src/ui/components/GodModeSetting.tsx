import { useState } from 'react';
import { godModeOpen, setGodMode } from '../../sim/godMode';
import type { GameState } from '../../sim/types';
import { useGame } from '../store';
import { ConfirmDialog } from './ConfirmDialog';

/** The switch for god mode in a career or manager save, where it starts off. */
export function GodModeSetting({ game }: { game: GameState }) {
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const [asking, setAsking] = useState(false);
  if (game.mode === 'watch') return null;
  const on = godModeOpen(game);

  return (
    <section aria-labelledby="god-mode-setting">
      <h2 id="god-mode-setting">God mode</h2>
      <p className="dim" style={{ maxWidth: '65ch' }}>
        {on
          ? 'On for this save. You can edit any driver, car, contract or the weather, your own included. Every edit is logged in the news.'
          : 'Off for this save, so your results are your own. Switch it on to edit any driver, car, contract or the weather.'}
      </p>
      <div className="button-row">
        {on ? (
          <button disabled={busy} onClick={() => void act((d) => setGodMode(d, false))}>Switch god mode off</button>
        ) : (
          <button disabled={busy} onClick={() => setAsking(true)}>Switch god mode on</button>
        )}
      </div>
      <ConfirmDialog
        open={asking}
        title="Switch god mode on?"
        confirmLabel="Switch it on"
        cancelLabel="Keep it off"
        onConfirm={() => {
          setAsking(false);
          void act((d) => setGodMode(d, true));
        }}
        onCancel={() => setAsking(false)}
      >
        <p>God mode appears in the menu and lets you change anything in this save, including your own {game.mode === 'career' ? 'driver' : 'team'}.</p>
        <p>The news records that it was switched on. You can switch it off again here.</p>
      </ConfirmDialog>
    </section>
  );
}
