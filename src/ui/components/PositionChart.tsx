import { useState } from 'react';
import type { GameState, RaceRecord } from '../../sim/types';
import { isMine } from '../player';
import { teamColour } from './links';

const ROW = 18;
const LEFT = 36;
const RIGHT = 56;
const TOP = 16;
const WIDTH = 960;

/** Lap-by-lap running order: one line per driver, coloured by team. */
export function PositionChart({ game, record }: { game: GameState; record: RaceRecord }) {
  const [focus, setFocus] = useState<string | null>(null);
  const cars = record.entries.length;
  const height = TOP * 2 + (cars - 1) * ROW;
  const x = (lap: number) => LEFT + (lap / record.laps) * (WIDTH - LEFT - RIGHT);
  const y = (position: number) => TOP + (position - 1) * ROW;

  const firstOfTeam = new Set<string>();
  const seenTeams = new Set<string>();
  for (const e of record.entries) {
    if (!seenTeams.has(e.teamId)) {
      seenTeams.add(e.teamId);
      firstOfTeam.add(e.driverId);
    }
  }

  const lines = record.entries.map((entry) => {
    const points: string[] = [`${x(0)},${y(entry.grid)}`];
    let last = { lap: 0, pos: entry.grid };
    for (const snap of record.lapChart) {
      const index = snap.order.indexOf(entry.driverId);
      if (index === -1) break;
      points.push(`${x(snap.lap)},${y(index + 1)}`);
      last = { lap: snap.lap, pos: index + 1 };
    }
    return { entry, points: points.join(' '), last, mine: isMine(game, entry.driverId, entry.teamId) };
  });
  // The player's cars are drawn last, in amber, so they sit on top of the field.
  lines.sort((a, b) => Number(a.mine) - Number(b.mine));
  const hasMine = lines.some((l) => l.mine);

  const ticks = Array.from({ length: Math.floor(record.laps / 10) + 1 }, (_, i) => i * 10);
  const driverCode = (id: string) => game.drivers[id]?.code ?? id.slice(0, 3).toUpperCase();

  return (
    <figure style={{ margin: 0 }}>
      <svg
        className="chart-svg"
        viewBox={`0 0 ${WIDTH} ${height}`}
        width="100%"
        role="img"
        aria-label="Running order on every lap"
        onMouseLeave={() => setFocus(null)}
      >
        {ticks.map((lap) => (
          <g key={lap}>
            <line x1={x(lap)} x2={x(lap)} y1={TOP - 8} y2={height - TOP + 8} stroke="var(--n-850)" />
            <text x={x(lap)} y={height - 2} textAnchor="middle">{lap === 0 ? 'Grid' : `L${lap}`}</text>
          </g>
        ))}
        {record.entries.map((_, i) => (
          <text key={i} x={LEFT - 10} y={y(i + 1) + 4} textAnchor="end">{i + 1}</text>
        ))}
        {lines.map(({ entry, points, last, mine }) => {
          const dimmed = focus !== null ? focus !== entry.driverId : hasMine && !mine;
          return (
            <g
              key={entry.driverId}
              opacity={dimmed ? (focus !== null ? 0.18 : 0.5) : 1}
              onMouseEnter={() => setFocus(entry.driverId)}
              style={{ cursor: 'default' }}
            >
              <title>{`${game.drivers[entry.driverId]?.lastName ?? entry.driverId}: P${entry.grid} → ${entry.status === 'dnf' ? 'DNF' : `P${entry.position}`}`}</title>
              <polyline
                points={points}
                fill="none"
                stroke={mine ? 'var(--accent)' : teamColour(game, entry.teamId)}
                strokeWidth={focus === entry.driverId || mine ? 3 : 1.75}
                strokeDasharray={mine || firstOfTeam.has(entry.driverId) ? undefined : '5 3'}
                strokeLinejoin="round"
              />
              <polyline points={points} fill="none" stroke="transparent" strokeWidth={10} />
              {entry.status === 'dnf' && (
                <text x={x(last.lap) + 4} y={y(last.pos) + 4} style={{ fill: 'var(--loss)' }}>✕</text>
              )}
              {entry.status === 'finished' && (
                <text
                  x={x(record.laps) + 8}
                  y={y(entry.position) + 4}
                  style={{ fill: mine ? 'var(--accent)' : 'var(--text-dim)', fontWeight: mine ? 700 : undefined }}
                >
                  {driverCode(entry.driverId)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="faint" style={{ fontSize: 'var(--text-xs)' }}>
        {hasMine && 'Your car is the amber line. '}
        Solid and dashed lines tell teammates apart. Hover a line to pick out one driver; ✕ marks a retirement.
      </figcaption>
    </figure>
  );
}
