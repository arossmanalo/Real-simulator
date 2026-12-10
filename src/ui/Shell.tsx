import { useEffect } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { careerSeatGap, mustAnswerOffers } from '../sim/careerMode';
import { signedForNextSeason } from '../sim/manager';
import { hasPendingPromotion, isSeasonComplete, nextSession } from '../sim/season';
import { sessionLabel } from './sessions';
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
  const upcoming = nextSession(game);
  const sessionNote = game.weekend?.watching
    ? ` · ${sessionLabel(game.weekend.watching, game.year)} live`
    : game.weekend && upcoming ? ` · ${sessionLabel(upcoming, game.year)} next` : '';

  return (
    <>
      <header className="shell-header">
        <div className="shell-bar">
          <div className="shell-title">
            <strong>{game.year} season</strong>
            <span className="dim">
              {done
                ? 'All rounds complete'
                : `Round ${game.nextRound + 1} of ${game.calendar.length}: ${next?.name ?? ''}${sessionNote}`}
            </span>
          </div>
          <div className="shell-actions">
            {done && mustAnswerOffers(game) ? (
              <button className="primary" onClick={() => navigate('/game/hq')}>
                Answer your offers
              </button>
            ) : done ? (
              <button
                className="primary"
                disabled={busy}
                onClick={() => {
                  const signed = signedForNextSeason(game);
                  const warning =
                    `Your team has ${signed} of 2 race drivers signed for ${game.year + 1}. ` +
                    'The team will fill the empty seat itself over the winter. Start the season anyway?';
                  if (signed < 2 && !window.confirm(warning)) return;
                  const gap = careerSeatGap(game);
                  const role = gap === 'reserve' ? 'as a reserve driver, without a race seat' : 'without a seat';
                  const seatWarning =
                    `You go into ${game.year + 1} ${role}. Teams can still call you during the season, ` +
                    'but you will not race until one does. Start the season anyway?';
                  if (gap && !window.confirm(seatWarning)) return;
                  void nextSeason().then(() => navigate('/game/news'));
                }}
              >
                {busy ? 'Running the winter…' : `Start the ${game.year + 1} season`}
              </button>
            ) : (
              <>
                <button className="primary" onClick={() => navigate(`/game/round/${next?.round ?? game.nextRound + 1}`)}>
                  {game.weekend ? 'Continue weekend' : 'Go to weekend'}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    const round = next?.round ?? game.nextRound + 1;
                    void playWeekend().then(() => navigate(`/game/round/${round}`));
                  }}
                >
                  {busy ? 'Simulating…' : 'Simulate weekend'}
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    void playSeason().then(() => {
                      const after = useGame.getState().game;
                      if (after && hasPendingPromotion(after)) navigate('/game/hq');
                    })
                  }
                >
                  Run rest of season
                </button>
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
          {game.mode !== 'watch' && (
            <NavLink to="/game/hq">
              {game.mode === 'manager' ? 'Team HQ' : 'My career'}
              {(game.mode === 'manager' ? (game.manager?.offers.length ?? 0) : (game.career?.offers.length ?? 0)) > 0 && (
                <span className="nav-flag"> · offer</span>
              )}
            </NavLink>
          )}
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
