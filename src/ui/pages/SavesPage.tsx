import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteSave, exportSave, listSaves, loadSave, parseSaveFile, type SaveMeta } from '../../storage/saves';
import { NewGameForm } from '../components/NewGameForm';
import type { GameMode } from '../../sim/types';
import { useGame } from '../store';

const MODE_NAMES: Record<GameMode, string> = {
  watch: 'Watch',
  manager: 'Team manager',
  career: 'Career',
};

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function SavesPage() {
  const [saves, setSaves] = useState<SaveMeta[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { open, adopt } = useGame.getState();
  const storeError = useGame((s) => s.error);

  const refresh = () =>
    listSaves()
      .then(setSaves)
      .catch((error: unknown) => setProblem(`Could not read saves from this browser: ${String(error)}`));

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <main className="stack" style={{ maxWidth: 960 }}>
      <header>
        <p className="label">F1 season simulator</p>
        <h1>Paddock</h1>
        <p className="dim" style={{ maxWidth: '60ch', marginTop: 'var(--s-2)' }}>
          Start from a real grid. After round one every team runs itself: upgrades, contracts,
          drops and new talent, so the sport drifts away from real history.
        </p>
      </header>

      {(problem || storeError) && <div className="notice" role="alert">{problem ?? storeError}</div>}

      <section>
        <h2 style={{ marginBottom: 'var(--s-3)' }}>New game</h2>
        <NewGameForm />
      </section>

      <section>
        <div className="section-title">
          <h2>Saved games</h2>
          <button onClick={() => fileInput.current?.click()}>Import save file</button>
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
                .catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)));
            }}
          />
        </div>
        {saves === null ? (
          <p className="dim">Loading saves…</p>
        ) : saves.length === 0 ? (
          <p className="empty">No saved games yet. Pick a starting season above to begin one.</p>
        ) : (
          <div className="table-wrap">
            <table className="timing">
              <thead>
                <tr>
                  <th>Save</th>
                  <th>Mode</th>
                  <th>Started</th>
                  <th>Now</th>
                  <th>Last played</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {saves.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td className="dim">{MODE_NAMES[s.mode]}</td>
                    <td>{s.startYear}</td>
                    <td>{s.year}, round {Math.min(s.round + 1, s.rounds)}/{s.rounds}</td>
                    <td className="dim">{new Date(s.updatedAt).toLocaleString()}</td>
                    <td className="r">
                      <button onClick={() => void open(s.id).then(() => navigate('/game'))}>Continue</button>{' '}
                      <button
                        className="ghost"
                        onClick={() =>
                          void loadSave(s.id).then((state) => {
                            if (state) download(`${s.name.replace(/[^\w-]+/g, '_')}-${s.year}.json`, exportSave(state));
                          })
                        }
                      >
                        Export
                      </button>{' '}
                      <button
                        className="ghost danger"
                        onClick={() => {
                          if (window.confirm(`Delete "${s.name}"? This cannot be undone.`)) {
                            void deleteSave(s.id).then(refresh);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
