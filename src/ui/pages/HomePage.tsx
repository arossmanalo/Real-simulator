import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TRACK_OUTLINES } from '../../data/trackOutlines';
import { getTrack } from '../../data/tracks';
import { mustAnswerOffers } from '../../sim/careerMode';
import { activeContracts } from '../../sim/entrants';
import { canChooseNumberOne } from '../../sim/numbers';
import { hasPendingPromotion, isSeasonComplete, nextSession } from '../../sim/season';
import { constructorStandings, driverStandings } from '../../sim/standings';
import type { GameState } from '../../sim/types';
import { confidenceStanding } from '../components/CareerObjectives';
import { DriverLink, TeamLink, teamColour } from '../components/links';
import { NewsFeed } from '../components/NewsFeed';
import { callUpTeam, useRaceOnGuard, waitingCallUp } from '../components/RaceOnGuard';
import { TeamEmblem } from '../components/TeamEmblem';
import { PressPanel } from '../components/PressPanel';
import { SeasonVerdict, WinterRecap } from '../components/SeasonStory';
import { TitleClinch } from '../components/TitleClinch';
import { ordinal } from '../format';
import { liveryFor, liveryStyle } from '../livery';
import { useSeasonActions } from '../seasonActions';
import { isMine } from '../player';
import { sessionLabel } from '../sessions';
import { useGame, useOpenGame } from '../store';
import { outlinePath } from '../trackMap';

const TOWER_ROWS = 10;
const OUTLINE_PADDING = 24;

/** The circuit's shape, drawn under the round number. */
function CircuitOutline({ trackId, name }: { trackId: string; name: string }) {
  const outline = TRACK_OUTLINES[trackId];
  const d = useMemo(() => {
    const path = outline ? outlinePath(outline) : null;
    return path ? `M${path.points.map(([x, y]) => `${x},${y}`).join('L')}Z` : null;
  }, [outline]);
  if (!outline || !d) return null;
  return (
    <svg
      className="circuit-outline"
      viewBox={`${-OUTLINE_PADDING} ${-OUTLINE_PADDING} ${outline.width + OUTLINE_PADDING * 2} ${outline.height + OUTLINE_PADDING * 2}`}
      role="img"
      aria-label={`Layout of ${name}`}
    >
      <path d={d} />
    </svg>
  );
}

function lastTeamOf(game: GameState): Map<string, string> {
  const teamOf = new Map<string, string>();
  for (const w of game.results) for (const e of w.race.entries) teamOf.set(e.driverId, e.teamId);
  for (const c of activeContracts(game, 'race')) if (!teamOf.has(c.driverId)) teamOf.set(c.driverId, c.teamId);
  return teamOf;
}

/** The finished season: the champion on their team's colours, then what happens next. */
function SeasonEnd({ game }: { game: GameState }) {
  const navigate = useNavigate();
  const busy = useGame((s) => s.busy);
  const season = useSeasonActions();
  const answer = mustAnswerOffers(game);
  const champion = driverStandings(game.results)[0];
  const teams = constructorStandings(game.results)[0];
  const championTeam = champion ? lastTeamOf(game).get(champion.id) ?? null : null;
  const wins = champion
    ? game.results.filter((w) => w.race.entries[0]?.driverId === champion.id).length
    : 0;
  return (
    <section className="season-end" aria-labelledby="season-end-title">
      {champion && (
        <div className="champion" style={liveryStyle(liveryFor(teamColour(game, championTeam)))}>
          <p className="champion-mark" aria-hidden="true">1</p>
          <div>
            <p className="label">{game.year} world champion</p>
            <h1 id="season-end-title"><DriverLink game={game} id={champion.id} /></h1>
            <p>
              {championTeam && <>{game.teams[championTeam]?.shortName ?? championTeam} · </>}
              {champion.points} points · {wins} {wins === 1 ? 'win' : 'wins'}
            </p>
          </div>
        </div>
      )}
      <div className="season-next">
        {!champion && <h1 id="season-end-title">{game.year} is in the books</h1>}
        {teams && (
          <p className="meta">
            Constructors' champions: <TeamLink game={game} id={teams.id} />, {teams.points} points.
          </p>
        )}
      </div>
      <SeasonVerdict game={game} />
      <div className="season-next">
        <p className="meta">
          {answer
            ? 'You have contract offers to answer before the next season can start.'
            : 'Start the next season to run the winter: contracts, retirements, upgrades and rookies.'}
        </p>
        <div className="next-actions">
          {answer ? (
            <button className="primary big" onClick={() => navigate('/game/hq')}>Answer your offers</button>
          ) : season && (
            <button className="primary big" disabled={busy} onClick={season.startNextSeason}>{season.startLabel}</button>
          )}
        </div>
      </div>
    </section>
  );
}

function NextRace({ game }: { game: GameState }) {
  const navigate = useNavigate();
  const busy = useGame((s) => s.busy);
  const playWeekend = useGame((s) => s.playWeekend);
  const raceOn = useRaceOnGuard(game);
  const next = game.calendar[game.nextRound];

  if (!next) return <SeasonEnd game={game} />;

  const track = getTrack(next.trackId);
  const upcoming = nextSession(game);
  const live = game.weekend?.watching ?? null;
  let status = 'Next up · Practice';
  if (live) status = `Live now · ${sessionLabel(live, game.year)}`;
  else if (upcoming) status = `Next up · ${sessionLabel(upcoming, game.year)}`;
  return (
    <section className="next-race" aria-labelledby="next-race-name">
      <div className="round-mark">
        <p className="round-number" aria-hidden="true">{String(next.round).padStart(2, '0')}</p>
        <CircuitOutline trackId={next.trackId} name={track.name} />
      </div>
      <div>
        <h1 id="next-race-name">{next.name}</h1>
        <p className="meta">
          Round {next.round} of {game.calendar.length} · {track.name}, {track.country} · {track.laps} laps
          {next.sprint ? ' · sprint weekend' : ''}
        </p>
        <span className="slab">{status}</span>
        <div className="next-actions">
          {/* A waiting call-up takes the amber button, in the notice above. */}
          <button
            className={waitingCallUp(game) ? 'big' : 'primary big'}
            onClick={() => navigate(`/game/round/${next.round}`)}
          >
            {game.weekend ? 'Continue weekend' : 'Go to weekend'}
          </button>
          <button
            className="big"
            disabled={busy}
            onClick={() => raceOn.guard(() => void playWeekend().then(() => navigate(`/game/round/${next.round}`)))}
          >
            {busy ? 'Simulating…' : 'Simulate weekend'}
          </button>
        </div>
        {raceOn.dialog}
      </div>
    </section>
  );
}

function Situation({ game }: { game: GameState }) {
  const navigate = useNavigate();
  const standings = driverStandings(game.results);

  if (game.mode === 'career' && game.career) {
    const career = game.career;
    const driver = game.drivers[career.driverId];
    if (!driver) return null;
    const row = standings.findIndex((r) => r.id === driver.id);
    const points = standings[row]?.points ?? 0;
    const seat = activeContracts(game).find((c) => c.driverId === driver.id);
    const team = seat ? game.teams[seat.teamId] : undefined;
    const confidence = career.confidence;
    const offers = career.offers.length;
    return (
      <section className="situation" aria-labelledby="situation-title">
        <div>
          <h2 id="situation-title"><Link to="/game/hq">{driver.firstName} {driver.lastName}</Link></h2>
          <p>
            {seat && team ? `${seat.role === 'race' ? 'Race driver' : 'Reserve'} for ${team.name}` : 'No seat this season'}
            {career.feeder && career.feeder.year === game.year ? ` · racing in ${career.feeder.series.toUpperCase()}` : ''}
          </p>
        </div>
        <div className="statline">
          <div><p className="label">Championship</p><p className="value num">{row >= 0 && points > 0 ? ordinal(row + 1) : '–'}</p></div>
          <div><p className="label">Points</p><p className="value num">{points}</p></div>
          {confidence !== undefined && seat?.role === 'race' && (
            <div><p className="label">Team confidence</p><p className="value num">{Math.round(confidence)}</p></div>
          )}
        </div>
        {confidence !== undefined && seat?.role === 'race' && (
          <p>{`At ${Math.round(confidence)}, ${confidenceStanding(confidence).text}.`}</p>
        )}
        <PressPanel game={game} career={career} />
        {canChooseNumberOne(game) && (
          <p>
            <strong>You are the champion.</strong>{' '}
            {game.numberOne === driver.id ? 'You race with number 1' : `You keep number ${driver.number}`} unless you change it
            before round 1.
          </p>
        )}
        <div className="button-row">
          <button onClick={() => navigate('/game/hq')}>
            {offers > 0 && !waitingCallUp(game)
              ? `Answer ${offers} offer${offers === 1 ? '' : 's'}`
              : canChooseNumberOne(game) ? 'Choose your number' : 'Open my career'}
          </button>
        </div>
      </section>
    );
  }

  if (game.mode === 'manager' && game.manager) {
    const manager = game.manager;
    const team = manager.teamId ? game.teams[manager.teamId] : undefined;
    const now = team ? constructorStandings(game.results).findIndex((r) => r.id === team.id) + 1 : 0;
    const offers = manager.offers.length;
    return (
      <section className="situation" aria-labelledby="situation-title">
        <div>
          <h2 id="situation-title"><Link to="/game/hq">{team ? team.name : 'Out of work'}</Link></h2>
          <p>{manager.name ? `${manager.name}, team principal` : 'Team principal'}</p>
        </div>
        {team && (
          <div className="statline">
            <div><p className="label">Board target</p><p className="value num">{manager.expectedPosition ? ordinal(manager.expectedPosition) : '–'}</p></div>
            <div><p className="label">Now</p><p className="value num">{now > 0 && game.results.length > 0 ? ordinal(now) : '–'}</p></div>
            <div><p className="label">Board confidence</p><p className="value num">{Math.round(manager.confidence)}</p></div>
          </div>
        )}
        <div className="button-row">
          <button onClick={() => navigate('/game/hq')}>
            {offers > 0 ? `See ${offers} job offer${offers === 1 ? '' : 's'}` : 'Open team HQ'}
          </button>
        </div>
      </section>
    );
  }
  return null;
}

function LastRace({ game }: { game: GameState }) {
  const last = game.results[game.results.length - 1];
  const round = last ? game.calendar.find((r) => r.round === last.round) : undefined;
  if (!last || !round) return null;
  return (
    <section aria-labelledby="last-race-title">
      <div className="section-title">
        <h2 id="last-race-title">Last race: {round.name}</h2>
        <Link to={`/game/round/${last.round}`}>Full weekend</Link>
      </div>
      <ol className="podium">
        {last.race.entries.slice(0, 3).map((e) => (
          <li key={e.driverId}>
            <span className="chip" style={{ background: teamColour(game, e.teamId) }} aria-hidden="true" />
            <span className="p">{e.position}</span>
            <span>
              <span className="who"><DriverLink game={game} id={e.driverId} /></span>
              <span className="dim"> · {game.teams[e.teamId]?.shortName}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DriversTower({ game }: { game: GameState }) {
  const teamOf = lastTeamOf(game);
  const rows = driverStandings(game.results);
  const mineIndex = rows.findIndex((r) => isMine(game, r.id, teamOf.get(r.id) ?? null));
  const shown = rows.slice(0, TOWER_ROWS).map((row, i) => ({ row, i }));
  const mineRow = rows[mineIndex];
  const extra = mineIndex >= TOWER_ROWS && mineRow ? { row: mineRow, i: mineIndex } : null;
  const leader = rows[0]?.points ?? 0;

  const line = ({ row, i }: { row: (typeof rows)[number]; i: number }) => {
    const driver = game.drivers[row.id];
    const teamId = teamOf.get(row.id) ?? null;
    const mine = isMine(game, row.id, teamId);
    return (
      <Link key={row.id} to={`/game/drivers/${row.id}`} className={`tower-row${mine ? ' mine' : ''}`}>
        <span className="p">{i + 1}</span>
        <span className="chip" style={{ background: teamColour(game, teamId) }} aria-hidden="true" />
        <span className="who">
          {driver?.lastName ?? row.id}
          <small>{teamId ? game.teams[teamId]?.shortName : ''}</small>
        </span>
        <span className="pts" title={i > 0 ? `${leader - row.points} behind the leader` : 'Leader'}>{row.points}</span>
      </Link>
    );
  };

  return (
    <section className="tower tower-drivers" aria-labelledby="tower-drivers">
      <div className="section-title">
        <h2 id="tower-drivers">Drivers</h2>
        <Link to="/game/standings">All standings</Link>
      </div>
      {rows.length === 0 ? (
        <p className="empty">The standings start after round 1.</p>
      ) : (
        <>
          {shown.map(line)}
          {extra && <div className="tower-split" aria-hidden="true" />}
          {extra && line(extra)}
        </>
      )}
    </section>
  );
}

function ConstructorsTower({ game }: { game: GameState }) {
  const rows = constructorStandings(game.results);
  if (rows.length === 0) return null;
  return (
    <section className="tower tower-constructors" aria-labelledby="tower-constructors">
      <div className="section-title">
        <h2 id="tower-constructors">Constructors</h2>
      </div>
      {rows.map((row, i) => (
        <Link key={row.id} to={`/game/teams/${row.id}`} className={`tower-row with-emblem${isMine(game, null, row.id) ? ' mine' : ''}`}>
          <span className="p">{i + 1}</span>
          <TeamEmblem game={game} teamId={row.id} />
          <span className="who">{game.teams[row.id]?.shortName ?? row.id}</span>
          <span className="pts">{row.points}</span>
        </Link>
      ))}
    </section>
  );
}

/**
 * The in-game home: what is next and where you stand, then the drivers'
 * tower, then what just happened. On a wide screen the towers sit in the
 * right column; on a narrow one the drivers' tower comes before the news.
 */
export function HomePage() {
  const game = useOpenGame();
  const navigate = useNavigate();
  const promotion = hasPendingPromotion(game) && !isSeasonComplete(game);
  const callUp = waitingCallUp(game);
  return (
    <div className="home">
      <div className="home-main home-now">
        {/* At season end the champion block says it, larger. */}
        {!isSeasonComplete(game) && <TitleClinch game={game} />}
        {promotion && (
          <div className="call-up">
            <h2>{callUp ? `${callUpTeam(game, callUp)} want you now` : 'A team wants you now'}</h2>
            <p>
              {callUp
                ? 'They offer a race seat from the next race. You can only move between weekends, so the offer lapses if you start this one without answering.'
                : 'You can only move between weekends, so the offer lapses when this one ends. They wait a few races before asking again.'}
            </p>
            {callUp && (
              <div className="button-row">
                <button className="primary big" onClick={() => navigate('/game/hq')}>
                  Answer the {callUpTeam(game, callUp)} offer
                </button>
              </div>
            )}
          </div>
        )}
        <WinterRecap game={game} />
        <NextRace game={game} />
        {/* At season end the verdict above tells the player's season. */}
        {!isSeasonComplete(game) && <Situation game={game} />}
      </div>
      <DriversTower game={game} />
      <div className="home-main home-story">
        <LastRace game={game} />
        <section aria-labelledby="news-title">
          <div className="section-title">
            <h2 id="news-title">Latest news</h2>
            <Link to="/game/news">All news</Link>
          </div>
          <NewsFeed game={game} items={game.news.slice(-8).reverse()} />
        </section>
      </div>
      <ConstructorsTower game={game} />
    </div>
  );
}
