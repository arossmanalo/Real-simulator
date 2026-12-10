import { numberLivery } from '../../data/teamLiveries';
import type { GameState } from '../../sim/types';
import { teamColour } from './links';

const DIGIT_WIDTH = 52;
const SIDE = 18;
const HEIGHT = 100;
/** Matches --rake (12px) at the number's usual drawn size. */
const RAKE = 14;

interface RaceNumberProps {
  game: GameState;
  number: number | null;
  teamId: string | null;
  /** `hero` is the big numeral on a driver page; `inline` sits in a table row. */
  size?: 'inline' | 'hero';
}

/** A race number painted in the team's livery: base fill, trim outline and an optional slanted stripe. */
export function RaceNumber({ game, number, teamId, size = 'inline' }: RaceNumberProps) {
  if (number === null) return null;
  const livery = numberLivery(teamId, game.year, teamColour(game, teamId));
  const text = String(number);
  const width = text.length * DIGIT_WIDTH + SIDE * 2;
  return (
    <svg
      className={`race-number ${size}`}
      viewBox={`0 0 ${width} ${HEIGHT}`}
      role="img"
      aria-label={`Number ${text}`}
    >
      {livery.stripe && (
        <polygon
          points={`${RAKE},58 ${width},58 ${width - RAKE},82 0,82`}
          fill={livery.stripe}
        />
      )}
      <text
        x={width / 2}
        y={88}
        textAnchor="middle"
        fill={livery.base}
        stroke={livery.trim}
        strokeWidth={7}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {text}
      </text>
    </svg>
  );
}
