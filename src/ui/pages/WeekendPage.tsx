import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTrack } from '../../data/tracks';
import { rulesForYear } from '../../sim/rules';
import type {
  CalendarRound,
  GameState,
  PracticeResult,
  QualifyingResult,
  RaceRecord,
  SessionId,
  WeekendSessions,
} from '../../sim/types';
import { weekendSessions } from '../../sim/weekend/weekend';
import { LivePlayback } from '../components/LivePlayback';
import { PositionChart } from '../components/PositionChart';
import { RaceCallsPanel } from '../components/RaceCallsPanel';
import { WeekendPlanPanel } from '../components/WeekendPlanPanel';
import { ResultSlab } from '../components/ResultSlab';
import { useRaceOnGuard, waitingCallUp } from '../components/RaceOnGuard';
import { ClassificationTable, PracticeTable, QualifyingTable } from '../components/tables';
import { TrackProfile } from '../components/TrackProfile';
import { playerCarIds } from '../player';
import { isPractice, isWatchable, sessionLabel } from '../sessions';
import { useGame, useOpenGame } from '../store';

type RaceView = 'result' | 'summary' | 'replay';
type SessionRecord =
  | { kind: 'practice'; result: PracticeResult }
  | { kind: 'qualifying'; result: QualifyingResult }
  | { kind: 'race'; result: RaceRecord };

const KEY_EVENTS: RaceRecord['events'][number]['kind'][] = [
  'start', 'mechanical', 'crash', 'collision', 'safetyCar', 'virtualSafetyCar', 'greenFlag', 'rain', 'drying', 'fastestLap', 'teamOrder', 'teamOrderIgnored', 'finish',
];

function recordOf(sessions: WeekendSessions, id: SessionId): SessionRecord | null {
  if (isPractice(id)) {
    const result = sessions.practice.find((p) => p.number === Number(id.slice(2)));
    return result ? { kind: 'practice', result } : null;
  }
  if (id === 'qualifying' || id === 'sprintQualifying') {
    const result = sessions[id];
    return result ? { kind: 'qualifying', result } : null;
  }
  const result = sessions[id === 'sprint' ? 'sprint' : 'race'];
  return result ? { kind: 'race', result } : null;
}

function leaderOf(record: SessionRecord): { driverId: string; teamId: string } | undefined {
  return record.result.entries[0];
}

function RaceSession({ game, record, trackId }: { game: GameState; record: RaceRecord; trackId: string }) {
  const [view, setView] = useState<RaceView>('summary');
  const overtakes = record.events.filter((e) => e.kind === 'overtake').length;
  const stops = record.entries.reduce((s, e) => s + e.pitStops, 0);
  const dnfs = record.entries.filter((e) => e.status === 'dnf').length;

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="segmented" role="group" aria-label="How to show the race">
          <button aria-pressed={view === 'result'} onClick={() => setView('result')}>Result</button>
          <button aria-pressed={view === 'summary'} onClick={() => setView('summary')}>Summary</button>
          <button aria-pressed={view === 'replay'} onClick={() => setView('replay')}>Replay</button>
        </div>
        <p className="dim" style={{ fontSize: 'var(--text-sm)' }}>
          {record.laps} laps · {record.weather === 'wet' ? 'rain affected' : 'dry'} · {overtakes} passes · {stops} stops · {dnfs} {dnfs === 1 ? 'retirement' : 'retirements'}
        </p>
      </div>

      {view === 'result' && <ClassificationTable game={game} record={record} />}

      {view === 'summary' && (
        <>
          <div className="split result-split">
            <ClassificationTable game={game} record={record} />
            <section>
              <h3 style={{ marginBottom: 'var(--s-2)' }}>Key moments</h3>
              <ul className="feed">
                {record.events
                  .filter((e) => KEY_EVENTS.includes(e.kind))
                  .map((e, i) => (
                    <li key={i}>
                      <span className="kind">{e.lap === 0 ? 'Start' : `Lap ${e.lap}`}</span>
                      <span>{e.text}</span>
                    </li>
                  ))}
              </ul>
            </section>
          </div>
          <section>
            <h3 style={{ marginBottom: 'var(--s-2)' }}>Position chart</h3>
            <PositionChart game={game} record={record} />
          </section>
        </>
      )}

      {view === 'replay' && <LivePlayback game={game} record={record} trackId={trackId} />}
    </div>
  );
}

function SessionResult({ game, record, trackId }: { game: GameState; record: SessionRecord; trackId: string }) {
  if (record.kind === 'race') return <RaceSession game={game} record={record.result} trackId={trackId} />;
  return (
    <div className="stack">
      {record.result.weather === 'wet' && <p className="label" style={{ color: 'var(--wet)' }}>Wet session</p>}
      {record.kind === 'practice'
        ? <PracticeTable game={game} result={record.result} />
        : <QualifyingTable game={game} result={record.result} />}
    </div>
  );
}

/** The run, skip and watch buttons for the next session of the weekend. */
function SessionControls({ game, id }: { game: GameState; id: SessionId }) {
  const busy = useGame((s) => s.busy);
  const { runSession, skipSession, playWeekend } = useGame.getState();
  const raceOn = useRaceOnGuard(game);
  // While a call-up waits, the amber goes to answering it, in the top bar.
  const start = waitingCallUp(game) ? undefined : 'primary';
  const label = sessionLabel(id, game.year);
  const myCars = isWatchable(id) ? playerCarIds(game) : [];
  // Practice and qualifying are where the career driver's weekend plan acts.
  const planFor = !isWatchable(id) && playerCarIds(game).length > 0 && game.mode === 'career';

  return (
    <section className="session-control" aria-label="Next session">
      <div>
        <h2>Up next: {label}</h2>
        <p className="dim">
          {isPractice(id) && 'Shows who has pace this weekend. It does not decide any grid.'}
          {id === 'qualifying' && 'Q1, Q2 and Q3 set the Grand Prix grid.'}
          {id === 'sprintQualifying' && 'Sets the grid for the sprint.'}
          {isWatchable(id) && 'Watch it lap by lap on the track map, or get the result straight away.'}
        </p>
      </div>
      <div className="toolbar">
        {isWatchable(id) ? (
          <>
            <button className={start} disabled={busy} onClick={() => raceOn.guard(() => void runSession(true))}>Watch live</button>
            <button disabled={busy} onClick={() => raceOn.guard(() => void runSession(false))}>Simulate instantly</button>
          </>
        ) : (
          <button className={start} disabled={busy} onClick={() => raceOn.guard(() => void runSession(false))}>
            Run {label.toLowerCase()}
          </button>
        )}
        {isPractice(id) && (
          <button disabled={busy} onClick={() => raceOn.guard(() => void skipSession())}>Skip {label.toLowerCase()}</button>
        )}
        <button className="ghost" disabled={busy} onClick={() => raceOn.guard(() => void playWeekend())}>
          Simulate rest of weekend
        </button>
      </div>
      {raceOn.dialog}
      {planFor && game.career && (
        <details className="race-calls">
          <summary>Your plan for the {label.toLowerCase()}</summary>
          <WeekendPlanPanel game={game} career={game.career} />
        </details>
      )}
      {myCars.length > 0 && (
        <details className="race-calls">
          <summary>Your instructions for the {label.toLowerCase()}</summary>
          <RaceCallsPanel game={game} driverIds={myCars} />
        </details>
      )}
    </section>
  );
}

/** On a phone the session strip scrolls sideways; this keeps the session being shown in view. */
function keepInView(tab: HTMLElement | null): void {
  const strip = tab?.parentElement;
  if (!tab || !strip) return;
  const stripBox = strip.getBoundingClientRect();
  const tabBox = tab.getBoundingClientRect();
  if (tabBox.left < stripBox.left) strip.scrollLeft -= stripBox.left - tabBox.left;
  else if (tabBox.right > stripBox.right) strip.scrollLeft += tabBox.right - stripBox.right;
}

interface WeekendView {
  sessions: WeekendSessions | null;
  done: SessionId[];
  watching: SessionId | null;
  /** The session the player can run now, if this is the next round. */
  next: SessionId | null;
}

function viewOf(game: GameState, round: CalendarRound, timetable: SessionId[]): WeekendView {
  const result = game.results.find((r) => r.round === round.round);
  if (result) return { sessions: result, done: timetable, watching: null, next: null };
  const isNextRound = game.calendar[game.nextRound]?.round === round.round;
  const live = isNextRound && game.weekend?.round === round.round ? game.weekend : null;
  const done = live?.done ?? [];
  const watching = live?.watching ?? null;
  const next = isNextRound && !watching ? timetable.find((id) => !done.includes(id)) ?? null : null;
  return { sessions: live, done, watching, next };
}

export function WeekendPage() {
  const game = useOpenGame();
  const revealSession = useGame((s) => s.revealSession);
  const roundNumber = Number(useParams().round);
  const round = game.calendar.find((r) => r.round === roundNumber);
  const [picked, setPicked] = useState<{ id: SessionId; at: number } | null>(null);

  if (!round) {
    return <p className="empty">There is no round {roundNumber} this season. <Link to="/game/calendar">Back to the calendar</Link></p>;
  }

  const track = getTrack(round.trackId);
  const timetable = weekendSessions(round, rulesForYear(game.year));
  const { sessions, done, watching, next } = viewOf(game, round, timetable);
  const result = game.results.find((r) => r.round === round.round);

  const ran = (id: SessionId) => (sessions ? recordOf(sessions, id) : null);
  const viewable = timetable.filter((id) => id === watching || (done.includes(id) && ran(id)));
  // A pick only holds until another session runs; then the newest one shows.
  const progress = done.length + (watching ? 1 : 0);
  const latest = watching ?? viewable[viewable.length - 1] ?? null;
  const selected = picked && picked.at === progress && viewable.includes(picked.id) ? picked.id : latest;
  const selectedRecord = selected && selected !== watching ? ran(selected) : null;
  const watchedRecord = watching && sessions ? recordOf(sessions, watching) : null;

  const statusOf = (id: SessionId): string => {
    if (id === watching) return 'Live';
    if (done.includes(id)) {
      const record = ran(id);
      const leader = record ? leaderOf(record) : undefined;
      if (!record) return 'Skipped';
      return leader ? `P1 ${game.drivers[leader.driverId]?.lastName ?? ''}` : 'Done';
    }
    return id === next ? 'Next' : '';
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{round.name}</h1>
          <p className="meta">
            {game.year} · Round {round.round}{round.sprint ? ' · Sprint weekend' : ''} · {track.name}, {track.country}
          </p>
        </div>
      </div>

      {result && <ResultSlab game={game} result={result} />}

      <div className="tabs timetable" role="tablist" aria-label="Sessions">
        {timetable.map((id) => {
          const open = viewable.includes(id);
          return (
            <button
              key={id}
              role="tab"
              aria-selected={selected === id}
              ref={selected === id ? keepInView : undefined}
              disabled={!open}
              onClick={() => setPicked({ id, at: progress })}
            >
              <span>{sessionLabel(id, game.year)}</span>
              <span className={`timetable-status${id === watching || id === next ? ' now' : ''}`}>{statusOf(id)}</span>
            </button>
          );
        })}
      </div>

      <div className="stack">
        {next && <SessionControls game={game} id={next} />}

        {selected === watching && watchedRecord?.kind === 'race' ? (
          <LivePlayback
            key={`live-${round.round}-${watching}`}
            game={game}
            record={watchedRecord.result}
            trackId={round.trackId}
            live={{ onReveal: () => void revealSession() }}
          />
        ) : selectedRecord ? (
          <SessionResult key={`${round.round}-${selected}`} game={game} record={selectedRecord} trackId={round.trackId} />
        ) : (
          <section className="stack">
            <p className="dim">{next ? 'Nothing has run yet this weekend.' : 'This weekend has not been run yet.'}</p>
            <TrackProfile game={game} trackId={round.trackId} />
          </section>
        )}
      </div>
    </>
  );
}
