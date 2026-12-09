import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTrack } from '../../data/tracks';
import type { GameState, RaceRecord, WeekendResult } from '../../sim/types';
import { LivePlayback } from '../components/LivePlayback';
import { DriverCell } from '../components/links';
import { PositionChart } from '../components/PositionChart';
import { ClassificationTable, QualifyingTable } from '../components/tables';
import { TrackProfile } from '../components/TrackProfile';
import { useOpenGame } from '../store';

type Session = 'race' | 'qualifying' | 'sprint' | 'sprintQualifying';
type RaceView = 'result' | 'summary' | 'live';

const KEY_EVENTS: RaceRecord['events'][number]['kind'][] = [
  'start', 'mechanical', 'crash', 'collision', 'safetyCar', 'virtualSafetyCar', 'greenFlag', 'rain', 'drying', 'fastestLap', 'finish',
];

function RaceSession({ game, record }: { game: GameState; record: RaceRecord }) {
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
          <button aria-pressed={view === 'live'} onClick={() => setView('live')}>Live replay</button>
        </div>
        <p className="dim" style={{ fontSize: 'var(--text-sm)' }}>
          {record.laps} laps · {record.weather === 'wet' ? 'rain affected' : 'dry'} · {overtakes} passes · {stops} stops · {dnfs} retirements
        </p>
      </div>

      {view === 'result' && <ClassificationTable game={game} record={record} />}

      {view === 'summary' && (
        <>
          <div className="split">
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

      {view === 'live' && <LivePlayback key={record.laps + record.entries.map((e) => e.driverId).join()} game={game} record={record} />}
    </div>
  );
}

function sessionsOf(result: WeekendResult): { id: Session; label: string }[] {
  const list: { id: Session; label: string }[] = [{ id: 'race', label: 'Grand Prix' }, { id: 'qualifying', label: 'Qualifying' }];
  if (result.sprint) list.push({ id: 'sprint', label: 'Sprint' });
  if (result.sprintQualifying) list.push({ id: 'sprintQualifying', label: 'Sprint shootout' });
  return list;
}

export function WeekendPage() {
  const game = useOpenGame();
  const roundNumber = Number(useParams().round);
  const round = game.calendar.find((r) => r.round === roundNumber);
  const result = game.results.find((r) => r.round === roundNumber);
  const [session, setSession] = useState<Session>('race');

  if (!round) {
    return <p className="empty">There is no round {roundNumber} this season. <Link to="/game/calendar">Back to the calendar</Link></p>;
  }

  const track = getTrack(round.trackId);
  const winner = result?.race.entries[0];

  return (
    <>
      <div className="page-head">
        <div>
          <p className="label">{game.year} · Round {round.round}{round.sprint ? ' · Sprint weekend' : ''}</p>
          <h1>{round.name}</h1>
          <p className="dim">{track.name}, {track.country}</p>
        </div>
        {winner && (
          <div>
            <p className="label">Winner</p>
            <p style={{ fontSize: 'var(--text-lg)' }}><DriverCell game={game} id={winner.driverId} teamId={winner.teamId} /></p>
          </div>
        )}
      </div>

      {!result ? (
        <section className="stack">
          <p className="dim">This weekend has not been run yet.</p>
          <TrackProfile game={game} trackId={round.trackId} />
        </section>
      ) : (
        <>
          <div className="tabs" role="tablist">
            {sessionsOf(result).map((s) => (
              <button key={s.id} role="tab" aria-selected={session === s.id} onClick={() => setSession(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          {session === 'race' && <RaceSession key={`race-${round.round}`} game={game} record={result.race} />}
          {session === 'sprint' && result.sprint && <RaceSession key={`sprint-${round.round}`} game={game} record={result.sprint} />}
          {session === 'qualifying' && (
            <>
              {result.qualifying.weather === 'wet' && <p className="label" style={{ color: 'var(--wet)' }}>Wet session</p>}
              <QualifyingTable game={game} result={result.qualifying} />
            </>
          )}
          {session === 'sprintQualifying' && result.sprintQualifying && (
            <QualifyingTable game={game} result={result.sprintQualifying} />
          )}
        </>
      )}
    </>
  );
}
