import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { startableYears } from '../../data/seasons';
import { expectedPositions } from '../../sim/manager';
import { createNewGame } from '../../sim/newGame';
import type { GameMode, GameState } from '../../sim/types';
import { deleteSave, exportSave, listSaves, loadSave, parseSaveFile, type SaveMeta } from '../../storage/saves';
import { download, saveFileName } from '../download';
import { homeTeamId, liveryFor, liveryStyle } from '../livery';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { describeError } from '../errors';
import { useGame } from '../store';

const MODE_NAMES: Record<GameMode, string> = {
  watch: 'Watch',
  manager: 'Team manager',
  career: 'Career',
};

function progress(s: SaveMeta): string {
  const round = s.round >= s.rounds ? 'season complete' : `round ${s.round + 1} of ${s.rounds}`;
  return `${s.year} season, ${round}`;
}

function saveColour(state: GameState | null): string | null {
  if (!state) return null;
  return state.teams[homeTeamId(state) ?? '']?.colour ?? null;
}

/** Where the latest save stands, as the brand panel's big numeral: its next round and Grand Prix. */
function SaveMark({ state }: { state: GameState }) {
  const next = state.calendar[state.nextRound];
  const done = !next;
  return (
    <div className="save-mark">
      <p className={`save-mark-round${done ? ' year' : ''}`} aria-hidden="true">
        {done ? state.year : String(next.round).padStart(2, '0')}
      </p>
      <p className="save-mark-label">
        {done ? `${state.year} season complete` : `Round ${next.round} of ${state.calendar.length} · next up ${next.name}`}
      </p>
    </div>
  );
}

/** Brand panel shared by the landing and new-game pages, in the given team's colours. */
export function LandingFrame({
  colour,
  latest = null,
  children,
}: {
  colour: string | null;
  /** The save Continue would open; its progress fills the panel. */
  latest?: GameState | null;
  children: ReactNode;
}) {
  const years = startableYears();
  const latestYear = years[years.length - 1] ?? 2026;
  // With nothing else to wear, the frame takes the colours of the newest season's favourite.
  const favourite = useMemo(() => {
    const preview = createNewGame({ startYear: latestYear, seedText: 'preview', name: '', id: 'preview', createdAt: '' });
    for (const [teamId, position] of expectedPositions(preview)) if (position === 1) return preview.teams[teamId]?.colour ?? null;
    return null;
  }, [latestYear]);
  return (
    <div className="landing" style={liveryStyle(liveryFor(colour ?? favourite))}>
      <header className="landing-brand">
        <div>
          <Link to="/" className="wordmark">PADDOCK</Link>
          <p>
            An F1 season simulator. Start from a real grid; from round one every team runs itself, and the sport
            drifts away from real history.
          </p>
        </div>
        {latest && <SaveMark state={latest} />}
        <p className="years">Real grids {years[0]}–{years[years.length - 1]}</p>
      </header>
      <main className="landing-body">{children}</main>
    </div>
  );
}

/** The front door: continue the last save, start a new one, or manage saves. */
export function LandingPage() {
  const [saves, setSaves] = useState<SaveMeta[] | null>(null);
  const [latest, setLatest] = useState<GameState | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<SaveMeta | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { open, adopt } = useGame.getState();
  const busy = useGame((s) => s.busy);
  const storeError = useGame((s) => s.error);

  const refresh = () =>
    listSaves()
      .then((list) => {
        setSaves(list);
        const first = list[0];
        if (!first) {
          setLatest(null);
          return;
        }
        return loadSave(first.id).then(setLatest);
      })
      .catch((error: unknown) => setProblem(`Could not read saves from this browser: ${describeError(error)}`));

  useEffect(() => {
    void refresh();
  }, []);

  const resume = (id: string) => void open(id).then(() => navigate('/game'));
  const first = saves?.[0];
  const others = saves?.slice(1) ?? [];

  /** Export and Delete, folded away so Continue is the only button a save shows by default. */
  const saveMore = (s: SaveMeta) => (
    <details className="save-more">
      <summary>More<span className="visually-hidden"> for {s.name}</span></summary>
      <div className="save-more-menu">
        <button
          className="ghost"
          onClick={() =>
            void loadSave(s.id)
              .then((state) => {
                if (state) download(saveFileName(s.name, s.year), exportSave(state));
              })
              .catch((error: unknown) => setProblem(`Could not export "${s.name}": ${describeError(error)}`))
          }
        >
          Export
        </button>
        <button
          className="ghost danger"
          onClick={() => setToDelete(s)}
        >
          Delete
        </button>
      </div>
    </details>
  );

  return (
    <LandingFrame colour={saveColour(latest)} latest={latest}>
      {(problem || storeError) && <div className="notice" role="alert">{problem ?? storeError}</div>}

      {saves === null ? (
        <p className="dim">Loading your saves…</p>
      ) : first ? (
        <section className="continue" aria-labelledby="continue-title">
          <h1 id="continue-title">{first.name}</h1>
          <p className="meta">{MODE_NAMES[first.mode]} · {progress(first)} · started in {first.startYear}</p>
          <div className="actions">
            <button className="primary big" disabled={busy} onClick={() => resume(first.id)}>Continue</button>
            <button className="big" onClick={() => navigate('/new')}>New game</button>
            {saveMore(first)}
          </div>
        </section>
      ) : (
        <section className="continue" aria-labelledby="continue-title">
          <h1 id="continue-title">Start your first season</h1>
          <p className="meta">Pick a year, watch the AI run it, or take over a team or your own driver.</p>
          <div className="actions">
            <button className="primary big" onClick={() => navigate('/new')}>New game</button>
            <button className="big" onClick={() => fileInput.current?.click()}>Import a save file</button>
          </div>
        </section>
      )}

      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          file
            .text()
            .then((text) => adopt(parseSaveFile(text)))
            .then(() => navigate('/game'))
            .catch((error: unknown) => setProblem(`Could not import that file: ${describeError(error)}`));
        }}
      />

      {first && (
        <section aria-labelledby="saves-title">
          <div className="section-title">
            <h2 id="saves-title">Other saves</h2>
            <button onClick={() => fileInput.current?.click()}>Import a save file</button>
          </div>
          {others.length === 0 && <p className="dim">None yet. New game starts another; Import a save file brings one in.</p>}
          {others.length > 0 && <ul className="save-list">
            {/* The newest save leads the page with Continue, so the list holds the rest. */}
            {others.map((s) => (
              <li key={s.id}>
                <span className="chip" style={{ background: 'var(--line-strong)' }} aria-hidden="true" />
                <div>
                  <p className="save-name">{s.name}</p>
                  <p className="save-meta">
                    {MODE_NAMES[s.mode]} · {progress(s)} · last played {new Date(s.updatedAt).toLocaleString()}
                  </p>
                </div>
                <div className="save-actions">
                  <button disabled={busy} onClick={() => resume(s.id)}>Continue</button>
                  {saveMore(s)}
                </div>
              </li>
            ))}
          </ul>}
        </section>
      )}
      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete "${toDelete?.name ?? ''}"?`}
        confirmLabel="Delete save"
        cancelLabel="Keep it"
        danger
        onConfirm={() => {
          const save = toDelete;
          setToDelete(null);
          if (!save) return;
          deleteSave(save.id)
            .then(refresh)
            .catch((error: unknown) => setProblem(`Could not delete "${save.name}": ${describeError(error)}`));
        }}
        onCancel={() => setToDelete(null)}
      >
        <p>
          {toDelete && `${MODE_NAMES[toDelete.mode]} · ${progress(toDelete)}. `}
          This cannot be undone. Export it first if you might want it back.
        </p>
      </ConfirmDialog>
    </LandingFrame>
  );
}
