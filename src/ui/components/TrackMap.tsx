import { useMemo } from 'react';
import { TRACK_OUTLINES } from '../../data/trackOutlines';
import type { GameState } from '../../sim/types';
import { outlinePath, pointAt, type CarOnTrack } from '../trackMap';
import { teamColour } from './links';

const PADDING = 48;
const CAR_RADIUS = 13;

interface TrackMapProps {
  game: GameState;
  trackId: string;
  cars: CarOnTrack[];
  teamOf: Map<string, string>;
  /** Drivers to ring and label, such as those in a battle. */
  highlighted: Set<string>;
  /** Drivers to label even when not highlighted, such as the top three. */
  labelled: Set<string>;
}

/** The circuit outline with every running car on it. */
export function TrackMap({ game, trackId, cars, teamOf, highlighted, labelled }: TrackMapProps) {
  const outline = TRACK_OUTLINES[trackId];
  const path = useMemo(() => (outline ? outlinePath(outline) : null), [outline]);
  if (!outline || !path) return <p className="faint">No map for this circuit.</p>;

  const d = `M${path.points.map(([x, y]) => `${x},${y}`).join('L')}Z`;
  const [sx, sy] = pointAt(path, 0);
  const [nx, ny] = pointAt(path, 0.004);
  const angle = (Math.atan2(ny - sy, nx - sx) * 180) / Math.PI;
  // Leaders are drawn last so they sit on top of a car they are lapping.
  const drawOrder = [...cars].reverse();

  return (
    <figure className="track-map">
      <svg
        viewBox={`${-PADDING} ${-PADDING} ${outline.width + PADDING * 2} ${outline.height + PADDING * 2}`}
        role="img"
        aria-label="Track map showing where each car is"
      >
        <path className="track-line" d={d} />
        <rect
          className="track-start"
          x={-3}
          y={-22}
          width={6}
          height={44}
          transform={`translate(${sx} ${sy}) rotate(${angle})`}
        />
        {drawOrder.map((car) => {
          const [x, y] = pointAt(path, car.distance);
          const driver = game.drivers[car.driverId];
          const ringed = highlighted.has(car.driverId);
          const showLabel = ringed || labelled.has(car.driverId);
          return (
            <g key={car.driverId} transform={`translate(${x} ${y})`}>
              {ringed && <circle className="car-ring" r={CAR_RADIUS + 7} />}
              <circle className="car" r={CAR_RADIUS} fill={teamColour(game, teamOf.get(car.driverId) ?? null)} />
              {showLabel && (
                <text className="car-label" x={CAR_RADIUS + 6} y={5}>{driver?.code ?? car.driverId}</text>
              )}
            </g>
          );
        })}
      </svg>
      {outline.approximate && (
        <figcaption className="faint">Outline approximate: this layout is drawn from the main circuit.</figcaption>
      )}
    </figure>
  );
}
