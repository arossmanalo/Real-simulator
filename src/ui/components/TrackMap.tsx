import { useMemo } from 'react';
import { TRACK_OUTLINES } from '../../data/trackOutlines';
import type { GameState } from '../../sim/types';
import { outlinePath, pointAt, type CarOnTrack } from '../trackMap';
import { teamColour } from './links';

const PADDING = 48;
const CAR_RADIUS = 13;
/** A three-letter code at the label's 30px size, in map units. */
const LABEL_W = 56;
const LABEL_H = 28;
const GAP = CAR_RADIUS + 6;

interface LabelSpot {
  dx: number;
  dy: number;
  anchor: 'start' | 'end' | 'middle';
}

/** Right of the car first, then left, above and below. */
const RIGHT: LabelSpot = { dx: GAP, dy: 5, anchor: 'start' };
const SPOTS: LabelSpot[] = [
  RIGHT,
  { dx: -GAP, dy: 5, anchor: 'end' },
  { dx: 0, dy: -GAP - 4, anchor: 'middle' },
  { dx: 0, dy: GAP + LABEL_H - 4, anchor: 'middle' },
];

type Box = [number, number, number, number];

function labelBox(x: number, y: number, spot: LabelSpot): Box {
  const left = spot.anchor === 'start' ? x + spot.dx : spot.anchor === 'end' ? x + spot.dx - LABEL_W : x - LABEL_W / 2;
  return [left, y + spot.dy - LABEL_H + 6, LABEL_W, LABEL_H];
}

function overlaps(a: Box, b: Box): boolean {
  return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
}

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
  // Leaders are drawn last so they sit on top of a car they are lapping.
  const drawOrder = [...cars].reverse();

  // Labels are placed leader first; each takes the first side clear of the labels already down.
  const placed: Box[] = [];
  const spotOf = new Map<string, LabelSpot>();
  for (const car of cars) {
    if (!highlighted.has(car.driverId) && !labelled.has(car.driverId)) continue;
    const [x, y] = pointAt(path, car.distance);
    const spot = SPOTS.find((s) => !placed.some((box) => overlaps(box, labelBox(x, y, s)))) ?? RIGHT;
    placed.push(labelBox(x, y, spot));
    spotOf.set(car.driverId, spot);
  }

  return (
    <figure className="track-map">
      <svg
        viewBox={`${-PADDING} ${-PADDING} ${outline.width + PADDING * 2} ${outline.height + PADDING * 2}`}
        role="img"
        aria-label="Track map showing where each car is"
      >
        <path className="track-line" d={d} />
        {drawOrder.map((car) => {
          const [x, y] = pointAt(path, car.distance);
          const driver = game.drivers[car.driverId];
          const ringed = highlighted.has(car.driverId);
          const spot = spotOf.get(car.driverId);
          return (
            <g key={car.driverId} transform={`translate(${x} ${y})`}>
              {ringed && <circle className="car-ring" r={CAR_RADIUS + 7} />}
              <circle className="car" r={CAR_RADIUS} fill={teamColour(game, teamOf.get(car.driverId) ?? null)} />
              {spot && (
                <text className="car-label" x={spot.dx} y={spot.dy} textAnchor={spot.anchor}>
                  {driver?.code ?? car.driverId}
                </text>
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
