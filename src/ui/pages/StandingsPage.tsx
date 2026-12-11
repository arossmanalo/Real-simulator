import { useState } from 'react';
import { constructorStandings, driverStandings } from '../../sim/standings';
import type { GameState, StandingRow, WeekendResult } from '../../sim/types';
import { DriverCell, TeamLink } from '../components/links';
import { RaceNumber } from '../components/RaceNumber';
import { TeamEmblem } from '../components/TeamEmblem';
import { TitleClinch } from '../components/TitleClinch';
import { podiumClass } from '../format';
import { rowClass, teamRowClass } from '../player';
import { useRaceNumbers } from '../raceNumbers';
import { useOpenGame } from '../store';

function resultCell(weekend: WeekendResult, driverId: string): { text: string; className: string } {
  const entry = weekend.race.entries.find((e) => e.driverId === driverId);
  if (!entry) return { text: '', className: '' };
  if (entry.status === 'dnf') return { text: 'Ret', className: 'loss' };
  const className = podiumClass(entry.position) || (entry.position <= 10 ? '' : 'faint');
  return { text: String(entry.position), className };
}

/** A three-letter code for a Grand Prix column head, from its name: "Bahrain Grand Prix" is BAH. */
function raceCode(name: string): string {
  const first = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/)[0] ?? name;
  return first.slice(0, 3).toUpperCase();
}

function DriverTable({ game, rows }: { game: GameState; rows: StandingRow[] }) {
  const teamOf = new Map<string, string>();
  for (const w of game.results) for (const e of w.race.entries) teamOf.set(e.driverId, e.teamId);
  const leader = rows[0]?.points ?? 0;
  const numberOf = useRaceNumbers(game);
  return (
    <div className="table-wrap">
      <table className="timing standings-grid">
        <thead>
          <tr>
            <th className="sticky-pos">Pos</th>
            <th className="r wide-only">No</th>
            <th className="sticky-name">Driver</th>
            <th className="wide-only">Team</th>
            <th className="r">Pts</th>
            <th className="r">Gap</th>
            <th className="r">Wins</th>
            <th className="r">Poles</th>
            {game.results.map((w) => {
              const name = game.calendar.find((r) => r.round === w.round)?.name ?? `Round ${w.round}`;
              return <th key={w.round} className="r"><abbr title={name}>{raceCode(name)}</abbr></th>;
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id} className={rowClass(game, row.id, teamOf.get(row.id) ?? null)}>
              <td className="pos sticky-pos">{i + 1}</td>
              <td className="r wide-only"><RaceNumber game={game} number={numberOf(row.id)} teamId={teamOf.get(row.id) ?? null} /></td>
              <td className="sticky-name"><DriverCell game={game} id={row.id} teamId={teamOf.get(row.id) ?? null} teamLine /></td>
              <td className="dim wide-only"><TeamLink game={game} id={teamOf.get(row.id) ?? null} /></td>
              <td className="r"><strong>{row.points}</strong></td>
              <td className="r faint">{i === 0 ? '' : `−${leader - row.points}`}</td>
              <td className="r">{row.wins || ''}</td>
              <td className="r">{row.poles || ''}</td>
              {game.results.map((w) => {
                const cell = resultCell(w, row.id);
                return <td key={w.round} className={`r ${cell.className}`}>{cell.text}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ConstructorTable({ game, rows }: { game: GameState; rows: StandingRow[] }) {
  return (
    <div className="table-wrap">
      <table className="timing">
        <thead>
          <tr>
            <th>Pos</th>
            <th>Team</th>
            <th>Engine</th>
            <th className="r">Wins</th>
            <th className="r">Podiums</th>
            <th className="r">Poles</th>
            <th className="r">Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const team = game.teams[row.id];
            return (
              <tr key={row.id} className={teamRowClass(game, row.id)}>
                <td className="pos">{i + 1}</td>
                <td><TeamEmblem game={game} teamId={row.id} /><TeamLink game={game} id={row.id} /></td>
                <td className="dim">{team ? game.engines[team.engineId]?.name : ''}</td>
                <td className="r">{row.wins || ''}</td>
                <td className="r">{row.podiums || ''}</td>
                <td className="r">{row.poles || ''}</td>
                <td className="r"><strong>{row.points}</strong></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function StandingsPage() {
  const game = useOpenGame();
  const [tab, setTab] = useState<'drivers' | 'constructors'>('drivers');
  const drivers = driverStandings(game.results);
  const constructors = constructorStandings(game.results);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{game.year} standings</h1>
          <p className="meta">After {game.results.length} of {game.calendar.length} rounds</p>
        </div>
      </div>
      <TitleClinch game={game} />
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'drivers'} onClick={() => setTab('drivers')}>Drivers</button>
        <button role="tab" aria-selected={tab === 'constructors'} onClick={() => setTab('constructors')}>Constructors</button>
      </div>
      {game.results.length === 0 ? (
        <p className="empty">No races yet. Run the first weekend from the bar above.</p>
      ) : tab === 'drivers' ? (
        <DriverTable game={game} rows={drivers} />
      ) : (
        <ConstructorTable game={game} rows={constructors} />
      )}
    </>
  );
}
