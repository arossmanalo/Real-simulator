import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { lastTeamThisSeason } from '../sim/careerLegacy';
import { careerSeatGap, mustAnswerOffers } from '../sim/careerMode';
import { godModeOpen } from '../sim/godMode';
import { signedForNextSeason } from '../sim/manager';
import { hasPendingPromotion, isSeasonComplete, nextSession } from '../sim/season';
import type { GameState } from '../sim/types';
import { ConfirmDialog } from './components/ConfirmDialog';
import { HelpSheet } from './components/HelpSheet';
import { downloadSave } from './download';
import { callUpTeam, useRaceOnGuard, waitingCallUp } from './components/RaceOnGuard';
import { homeTeamId, LiveryContext, liveryFor, liveryStyle } from './livery';
import { SeasonActionsContext } from './seasonActions';
import { sessionLabel } from './sessions';
import { isShortcutKey } from './shortcuts';
import { rememberedSaveId, useGame } from './store';

/** Teams whose unanswered offers the winter throws away, named for the warning. */
function lapsingOffers(game: GameState): string[] {
  const team = (id: string) => game.teams[id]?.shortName ?? id;
  if (game.mode === 'manager') return (game.manager?.offers ?? []).map(team);
  return (game.career?.offers ?? []).map((o) => (o.role === 'race' ? team(o.teamId) : `${team(o.teamId)} (reserve)`));
}

function listed(names: string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  flag?: string | null;
  /** Other pages that belong to this section, for its active state. */
  covers?: (path: string) => boolean;
}

function navItems(game: GameState): NavItem[] {
  const offers = game.mode === 'manager' ? (game.manager?.offers.length ?? 0) : (game.career?.offers.length ?? 0);
  const next = game.calendar[game.nextRound];
  const items: NavItem[] = [{ to: '/game', label: 'Home', end: true }];
  if (game.mode !== 'watch') {
    items.push({ to: '/game/hq', label: game.mode === 'manager' ? 'Team HQ' : 'My career', flag: offers > 0 ? 'Offer' : null });
  }
  if (next) items.push({ to: `/game/round/${next.round}`, label: 'Race weekend' });
  items.push(
    // A past or future round's page belongs to the calendar; only the next round is Race weekend.
    {
      to: '/game/calendar',
      label: 'Calendar',
      covers: (path) => path.startsWith('/game/round/') && (!next || path !== `/game/round/${next.round}`),
    },
    { to: '/game/standings', label: 'Standings' },
    { to: '/game/teams', label: 'Teams' },
    { to: '/game/drivers', label: 'Drivers' },
    { to: '/game/news', label: 'News' },
    { to: '/game/history', label: 'History' },
  );
  if (godModeOpen(game)) items.push({ to: '/game/god', label: 'God mode' });
  return items;
}

/** Publishes the top bar's height as --topbar-h, so toolbars can stick just under it. */
function trackTopbarHeight(header: HTMLElement | null) {
  if (!header) return;
  const root = document.documentElement;
  const observer = new ResizeObserver(() => root.style.setProperty('--topbar-h', `${header.offsetHeight}px`));
  observer.observe(header);
  return () => observer.disconnect();
}

function NavList({ game, onPick }: { game: GameState; onPick?: () => void }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Game sections">
      {navItems(game).map((item) => {
        const content = (
          <>
            {item.label}
            {item.flag && <span className="nav-flag">{item.flag}</span>}
          </>
        );
        // NavLink only knows its own path, so a page the section covers gets a plain link marked current.
        return item.covers?.(pathname) ? (
          <Link key={item.to} to={item.to} onClick={onPick} className="active" aria-current="page">{content}</Link>
        ) : (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={onPick}>{content}</NavLink>
        );
      })}
    </nav>
  );
}

/** Who the player is, shown at the foot of the navigation. */
function Identity({ game, wornTeamId }: { game: GameState; wornTeamId: string | null }) {
  if (game.mode === 'career' && game.career) {
    const driver = game.drivers[game.career.driverId];
    const teamId = homeTeamId(game);
    return (
      <p className="rail-who">
        Your career
        <strong>{driver ? `${driver.firstName} ${driver.lastName}` : 'Your driver'}</strong>
        {teamId && game.teams[teamId] ? game.teams[teamId].shortName : 'No race seat'}
      </p>
    );
  }
  if (game.mode === 'manager' && game.manager) {
    const team = game.manager.teamId ? game.teams[game.manager.teamId] : undefined;
    return (
      <p className="rail-who">
        Team principal
        <strong>{game.manager.name || 'You'}</strong>
        {team ? team.shortName : 'Out of work'}
      </p>
    );
  }
  const worn = wornTeamId ? game.teams[wornTeamId] : undefined;
  return (
    <p className="rail-who">
      Watching
      <strong>{game.year} season</strong>
      {worn ? `${worn.shortName} colours` : ''}
    </p>
  );
}

/** Frame for every in-game page: navigation in the livery, season status and the sim controls. */
export function Shell() {
  const game = useGame((s) => s.game);
  const busy = useGame((s) => s.busy);
  const error = useGame((s) => s.error);
  const { playWeekend, playSeason, nextSeason, close, clearError, open } = useGame.getState();
  const navigate = useNavigate();
  const location = useLocation();
  const savedId = game ? null : rememberedSaveId();
  const [override, setOverride] = useState<string | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const [winterWarnings, setWinterWarnings] = useState<string[] | null>(null);
  const [askRestOfSeason, setAskRestOfSeason] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  // Which long run is in progress, so the busy label names the right one.
  const [running, setRunning] = useState<'season' | 'winter' | null>(null);
  const raceOn = useRaceOnGuard(game);

  useEffect(() => {
    if (savedId) void open(savedId);
  }, [savedId, open]);

  // N goes to the next race weekend and ? opens the help sheet, from any page of the game.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isShortcutKey(event)) return;
      // Some keyboards report Shift and "/" rather than "?".
      if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
        event.preventDefault();
        setHelpOpen(true);
      } else if (event.key === 'n' || event.key === 'N') {
        const current = useGame.getState().game;
        const round = current?.calendar[current.nextRound];
        if (round) navigate(`/game/round/${round.round}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  useEffect(() => {
    sheet.current?.close();
    // A new page starts at its top, not at the previous page's scroll position.
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (!game) {
    if (savedId) return <main className="solo"><p className="dim">Loading your save…</p></main>;
    return <Navigate to="/" replace />;
  }

  const wornTeamId = override ?? homeTeamId(game);
  const livery = liveryFor(wornTeamId ? game.teams[wornTeamId]?.colour : null);
  const done = isSeasonComplete(game);
  // Home has its own weekend and call-up buttons, so the bar does not repeat them there.
  const onHome = location.pathname === '/game' || location.pathname === '/game/';
  const next = game.calendar[game.nextRound];
  // The next round's own page has its session controls, so the bar does not repeat them.
  const onNextWeekend = next !== undefined && location.pathname === `/game/round/${next.round}`;
  const firstLeft = next?.round ?? game.nextRound + 1;
  const lastRound = game.calendar.length;
  const roundsLeft = firstLeft === lastRound ? `round ${lastRound}` : `rounds ${firstLeft}–${lastRound}`;
  const upcoming = nextSession(game);
  const callUp = waitingCallUp(game);
  const sessionNote = game.weekend?.watching
    ? ` · ${sessionLabel(game.weekend.watching, game.year)} live`
    : game.weekend && upcoming ? ` · ${sessionLabel(upcoming, game.year)} next` : '';

  const leave = () => {
    close();
    navigate('/');
  };

  const runRestOfSeason = () => {
    setAskRestOfSeason(false);
    setRunning('season');
    void playSeason().then(() => {
      setRunning(null);
      const after = useGame.getState().game;
      if (after && hasPendingPromotion(after)) navigate('/game/hq');
      // The season's end is told on home: the champion, then what comes next.
      else if (after && isSeasonComplete(after)) navigate('/game');
    });
  };

  const runWinter = () => {
    setWinterWarnings(null);
    setRunning('winter');
    void nextSeason().then(() => {
      setRunning(null);
      // Home opens the new season with what the winter did to you.
      navigate('/game');
    });
  };

  const retiring = game.career?.retirement ?? null;
  // A retiring driver's offers no longer matter, so they are not warned about.
  const lapsing = retiring ? [] : lapsingOffers(game);

  const startNextSeason = () => {
    const warnings: string[] = [];
    if (game.career && retiring) {
      const teamId = lastTeamThisSeason(game, game.career.driverId);
      const team = teamId ? game.teams[teamId] : undefined;
      warnings.push(
        retiring === 'manager' && team?.active
          ? `You retire at the end of ${game.year} and take over ${team.name} as team principal. ` +
            'The save becomes a team manager game for good.'
          : `You retire at the end of ${game.year} and the save carries on in watch mode for good, with god mode on.`,
      );
      setWinterWarnings(warnings);
      return;
    }
    const signed = signedForNextSeason(game);
    if (signed < 2) {
      warnings.push(
        `Your team has ${signed} of 2 race drivers signed for ${game.year + 1}. ` +
          `The team will fill the empty ${signed === 1 ? 'seat' : 'seats'} itself over the winter.`,
      );
    }
    const gap = careerSeatGap(game);
    if (gap) {
      const role = gap === 'reserve' ? 'as a reserve driver, without a race seat' : 'without a seat';
      warnings.push(
        `You go into ${game.year + 1} ${role}. Teams can still call you during the season, ` +
          'but you will not race until one does.',
      );
    }
    if (lapsing.length > 0) {
      const what = game.mode === 'manager' ? 'job offer' : 'offer';
      warnings.push(
        `Your ${lapsing.length === 1 ? what : `${lapsing.length} ${what}s`} from ${listed(lapsing)} ` +
          `${lapsing.length === 1 ? 'lapses' : 'lapse'} when the new season starts. Sign first if you want one.`,
      );
    }
    // The winter cannot be undone, so it always asks, even with nothing to warn about.
    setWinterWarnings(warnings);
  };

  const startLabel = running === 'winter'
    ? 'Running the winter…'
    : busy && done ? 'Saving…' : `Start the ${game.year + 1} season`;

  const exportFirst = (
    <p>
      <button className="ghost" onClick={() => downloadSave(game)}>Export the save first</button>
    </p>
  );

  return (
    <LiveryContext.Provider value={setOverride}>
      <SeasonActionsContext.Provider value={{ startNextSeason, startLabel }}>
        <div className="app" style={liveryStyle(livery)}>
          <aside className="rail on-team">
            <NavLink to="/game" end className="wordmark">PADDOCK</NavLink>
            <NavList game={game} />
            <div className="rail-foot">
              <Identity game={game} wornTeamId={wornTeamId} />
              <button onClick={leave}>Saves and new game</button>
              <button className="ghost" onClick={() => setHelpOpen(true)}>
                How it works <kbd aria-hidden="true">?</kbd>
              </button>
            </div>
          </aside>

          <div className="content">
            <div className="mobile-bar on-team">
              <NavLink to="/game" end className="wordmark">PADDOCK</NavLink>
              <button aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>Menu</button>
            </div>
            <dialog
              ref={sheet}
              className="nav-sheet on-team"
              aria-label="Menu"
              // A tap on the dimmed page beside the sheet lands on the dialog element: close it.
              onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                const outside = event.clientX > box.right || event.clientX < box.left
                  || event.clientY > box.bottom || event.clientY < box.top;
                if (event.target === event.currentTarget && outside) sheet.current?.close();
              }}
            >
              <div className="sheet-head">
                <span className="wordmark">PADDOCK</span>
                <button onClick={() => sheet.current?.close()}>Close</button>
              </div>
              <NavList game={game} onPick={() => sheet.current?.close()} />
              {/* On a phone the top bar keeps only its main action; the rest of the season controls live here. */}
              {!done && (
                <div className="sheet-actions">
                  <p className="label">Season</p>
                  {!onNextWeekend && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        sheet.current?.close();
                        raceOn.guard(() => void playWeekend().then(() => navigate(`/game/round/${firstLeft}`)));
                      }}
                    >
                      Simulate weekend
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => {
                      sheet.current?.close();
                      setAskRestOfSeason(true);
                    }}
                  >
                    Run rest of season
                  </button>
                </div>
              )}
              <div className="rail-foot">
                <Identity game={game} wornTeamId={wornTeamId} />
                <button onClick={leave}>Saves and new game</button>
                <button
                  className="ghost"
                  onClick={() => {
                    sheet.current?.close();
                    setHelpOpen(true);
                  }}
                >
                  How it works
                </button>
              </div>
            </dialog>
            <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} />

            <header className="topbar" ref={trackTopbarHeight}>
              <div className="topbar-title">
                <strong>{game.year} season</strong>
                <span className="dim">
                  {done
                    ? 'All rounds complete'
                    : `Round ${game.nextRound + 1} of ${game.calendar.length} · ${next?.name ?? ''}${sessionNote}`}
                </span>
              </div>
              <div className="topbar-actions">
                {done && mustAnswerOffers(game) ? (
                  <button className="primary" onClick={() => navigate('/game/hq')}>Answer your offers</button>
                ) : done ? (
                  <button className={onHome ? undefined : 'primary'} disabled={busy} onClick={startNextSeason}>
                    {startLabel}
                  </button>
                ) : (
                  <>
                    <button className="ghost" disabled={busy} onClick={() => setAskRestOfSeason(true)}>
                      Run rest of season
                    </button>
                    {!onNextWeekend && !onHome && (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => raceOn.guard(() => void playWeekend().then(() => navigate(`/game/round/${firstLeft}`)))}
                        >
                          {busy ? 'Simulating…' : 'Simulate weekend'}
                        </button>
                        <button
                          className={callUp ? undefined : 'primary'}
                          onClick={() => navigate(`/game/round/${firstLeft}`)}
                        >
                          {game.weekend ? 'Continue weekend' : 'Go to weekend'}
                        </button>
                      </>
                    )}
                    {callUp && !onHome && location.pathname !== '/game/hq' && (
                      <button className="primary" onClick={() => navigate('/game/hq')}>
                        Answer the {callUpTeam(game, callUp)} offer
                      </button>
                    )}
                  </>
                )}
              </div>
            </header>

            <main>
              {error && (
                <div className="notice" role="alert" style={{ marginBottom: 'var(--s-6)' }}>
                  {error} <button className="ghost" onClick={clearError}>Dismiss</button>
                </div>
              )}
              <Outlet />
            </main>
            <ConfirmDialog
              open={askRestOfSeason}
              title={callUp ? `Turn down ${callUpTeam(game, callUp)} and simulate ${roundsLeft}?` : `Simulate ${roundsLeft}?`}
              confirmLabel={callUp ? 'Turn them down and simulate' : 'Simulate the rest'}
              cancelLabel={callUp ? 'Keep the offer' : 'Not yet'}
              danger={callUp !== undefined}
              onConfirm={runRestOfSeason}
              onCancel={() => setAskRestOfSeason(false)}
            >
              {callUp && (
                <p>
                  <strong>The {callUpTeam(game, callUp)} offer waiting now is turned down</strong>: you can only move
                  between weekends.
                </p>
              )}
              <p>Every remaining weekend runs straight through to the end of the {game.year} season.</p>
              {game.mode === 'career' && <p>It stops early when a team makes you an offer, for now or for next season.</p>}
              <p>You cannot undo it.</p>
              {exportFirst}
            </ConfirmDialog>
            <ConfirmDialog
              open={winterWarnings !== null}
              title={`Start the ${game.year + 1} season?`}
              confirmLabel={`Start the ${game.year + 1} season`}
              cancelLabel={lapsing.length > 0 ? 'Review offers' : 'Not yet'}
              onConfirm={runWinter}
              onCancel={() => {
                setWinterWarnings(null);
                if (lapsing.length > 0) navigate('/game/hq');
              }}
            >
              {winterWarnings?.map((warning) => <p key={warning}>{warning}</p>)}
              <p>
                The winter runs contracts, retirements, car development and new rookies for {game.year + 1}. You cannot
                undo it.
              </p>
              {exportFirst}
            </ConfirmDialog>
            {raceOn.dialog}
          </div>
        </div>
      </SeasonActionsContext.Provider>
    </LiveryContext.Provider>
  );
}
