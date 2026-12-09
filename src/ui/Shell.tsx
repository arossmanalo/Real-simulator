import { useEffect } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { isSeasonComplete } from '../sim/season';
import { rememberedSaveId, useGame } from './store';

const NAV = [
  { to: '/game', label: 'Overview', end: true },
  { to: '/game/calendar', label: 'Calendar' },
  { to: '/game/standings', label: 'Standings' },
  { to: '/game/teams', label: 'Teams' },
  { to: '/game/drivers', label: 'Drivers' },
  { to: '/game/news', label: 'News' },
  { to: '/game/history', label: 'History' },
  { to: '/game/god', label: 'God mode' },
];

/** Frame for every in-game page: season status, the sim controls and navigation. */
export function Shell() {
  const game = useGame((s) => s.game);
  const busy = useGame((s) => s.busy);
  const error = useGame((s) => s.error);
  const { playWeekend, playSeason, nextSeason, close, clearError, open } = useGame.getState();
  const navigate = useNavigate();
  const savedId = game ? null : rememberedSaveId();

  useEffect(() => {
    if (savedId) void open(savedId);
  }, [savedId, open]);

  if (!game) {
    if (savedId) return <main><p className="dim">Loading your save…</p></main>;
    return <Navigate to="/" replace />;
  }

  const done = isSeasonComplete(game);
  const next = game.calendar[game.nextRound];

  return (
    <>
      <header className="shell-header">
        <div className="shell-bar">
          <div className="shell-title">
            <strong>{game.year} season</strong>
            <span className="dim">
              {done ? 'All rounds complete' : `Round ${game.nextRound + 1} of ${game.calendar.length}: ${next?.name ?? ''}`}
            </span>
          </div>
          <div className="shell-actions">
            {done ? (
              <button className="primary" disabled={busy} onClick={() => void nextSeason().then(() => navigate('/game/news'))}>
                {busy ? 'Running the winter…' : `Start the ${game.year + 1} season`}
              </button>
            ) : (
              <>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void playWeekend().then(() => navigate(`/game/round/${game.nextRound + 1}`))}
                >
                  {busy ? 'Simulating…' : `Run ${next?.sprint ? 'sprint weekend' : 'race weekend'}`}
                </button>
                <button disabled={busy} onClick={() => void playSeason()}>Run rest of season</button>
              </>
            )}
            <button
              className="ghost"
              onClick={() => {
                close();
                navigate('/');
              }}
            >
              Saves
            </button>
          </div>
        </div>
        <nav className="shell-nav" aria-label="Game sections">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>{item.label}</NavLink>
          ))}
        </nav>
      </header>
      <main>
        {error && (
          <div className="notice" role="alert" style={{ marginBottom: 'var(--s-4)' }}>
            {error} <button className="ghost" onClick={clearError}>Dismiss</button>
          </div>
        )}
        <Outlet />
      </main>
    </>
  );
}
