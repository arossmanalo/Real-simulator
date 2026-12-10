import type { GameState, PracticeResult, QualifyingResult, RaceRecord } from '../../sim/types';
import { gap, lapTime, raceGap } from '../format';
import { DriverCell, TeamLink } from './links';
import { rowClass } from '../player';

export function QualifyingTable({ game, result }: { game: GameState; result: QualifyingResult }) {
  const best = (e: QualifyingResult['entries'][number]) => e.q3 ?? e.q2 ?? e.q1;
  const pole = result.entries[0] ? best(result.entries[0]) : null;
  return (
    <div className="table-wrap">
      <table className="timing">
        <thead>
          <tr>
            <th>Pos</th>
            <th>Driver</th>
            <th>Team</th>
            <th className="r">Q1</th>
            <th className="r">Q2</th>
            <th className="r">Q3</th>
            <th className="r">Gap</th>
          </tr>
        </thead>
        <tbody>
          {result.entries.map((e) => {
            const time = best(e);
            return (
              <tr key={e.driverId} className={rowClass(game, e.driverId, e.teamId)}>
                <td className="pos">{e.position}</td>
                <td><DriverCell game={game} id={e.driverId} teamId={e.teamId} /></td>
                <td className="dim"><TeamLink game={game} id={e.teamId} /></td>
                <td className="r">{lapTime(e.q1)}</td>
                <td className="r">{lapTime(e.q2)}</td>
                <td className="r">{lapTime(e.q3)}</td>
                <td className="r dim">{e.position === 1 || time === null || pole === null ? '' : gap(time - pole)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ClassificationTable({ game, record }: { game: GameState; record: RaceRecord }) {
  const winner = record.entries[0];
  return (
    <div className="table-wrap">
      <table className="timing">
        <thead>
          <tr>
            <th>Pos</th>
            <th>Driver</th>
            <th className="wide-only">Team</th>
            <th className="r wide-only">Grid</th>
            <th className="r">+/-</th>
            <th className="r wide-only">Stops</th>
            <th className="r wide-only">Best lap</th>
            <th className="r">Time / gap</th>
            <th className="r">Pts</th>
          </tr>
        </thead>
        <tbody>
          {record.entries.map((e) => {
            const change = e.status === 'finished' ? e.grid - e.position : null;
            return (
              <tr key={e.driverId} className={rowClass(game, e.driverId, e.teamId, e.status === 'dnf' ? 'out' : undefined)}>
                <td className="pos">{e.status === 'dnf' ? 'DNF' : e.position}</td>
                <td><DriverCell game={game} id={e.driverId} teamId={e.teamId} teamLine /></td>
                <td className="dim wide-only"><TeamLink game={game} id={e.teamId} /></td>
                <td className="r wide-only">{e.grid}</td>
                <td className={`r ${change && change > 0 ? 'gain' : change && change < 0 ? 'loss' : 'faint'}`}>
                  {change === null ? '' : change > 0 ? `▲${change}` : change < 0 ? `▼${-change}` : '–'}
                </td>
                <td className="r wide-only">{e.pitStops}</td>
                <td className={`r wide-only ${e.fastestLap ? 'highlight' : ''}`}>{lapTime(e.bestLap)}</td>
                <td className="r">{raceGap(e, winner, record.laps)}</td>
                <td className="r">{e.points > 0 ? e.points : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function PracticeTable({ game, result }: { game: GameState; result: PracticeResult }) {
  const fastest = result.entries[0]?.bestLap ?? null;
  return (
    <div className="table-wrap">
      <table className="timing">
        <thead>
          <tr>
            <th>Pos</th>
            <th>Driver</th>
            <th>Team</th>
            <th className="r">Best lap</th>
            <th className="r">Gap</th>
            <th className="r">Laps</th>
          </tr>
        </thead>
        <tbody>
          {result.entries.map((e) => (
            <tr key={e.driverId} className={rowClass(game, e.driverId, e.teamId)}>
              <td className="pos">{e.position}</td>
              <td><DriverCell game={game} id={e.driverId} teamId={e.teamId} /></td>
              <td className="dim"><TeamLink game={game} id={e.teamId} /></td>
              <td className="r">{lapTime(e.bestLap)}</td>
              <td className="r dim">{e.position === 1 || fastest === null ? '' : gap(e.bestLap - fastest)}</td>
              <td className="r">{e.laps}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
