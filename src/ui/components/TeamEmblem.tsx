import { emblemShape, numberLivery, type EmblemShape } from '../../data/teamLiveries';
import type { GameState } from '../../sim/types';
import { liveryFor } from '../livery';
import { teamColour } from './links';

/**
 * Logo images the player adds themselves: src/assets/logos/<team id>.svg
 * (or .png / .webp / .jpg). That folder is git-ignored; none ship with the app.
 */
const LOGO_FILES = import.meta.glob<string>('../../assets/logos/*.{svg,png,webp,jpg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

function logoFor(teamId: string): string | null {
  for (const [path, url] of Object.entries(LOGO_FILES)) {
    const file = path.split('/').pop() ?? '';
    if (file.slice(0, file.lastIndexOf('.')) === teamId) return url;
  }
  return null;
}

/** Outlines on a 40×40 grid; every team ever on the same grid has a different one. */
const SHAPES: Record<EmblemShape, string> = {
  circle: 'M20 2a18 18 0 1 1 0 36a18 18 0 1 1 0-36Z',
  shield: 'M4 3h32v17c0 9-7 14-16 18C11 34 4 29 4 20Z',
  diamond: 'M20 1L39 20L20 39L1 20Z',
  rake: 'M8 5h31l-7 30H1Z',
  square: 'M3 3h34v34H3Z',
  'wide-hex': 'M9 6h22l8 14l-8 14H9L1 20Z',
  triangle: 'M20 2L39 37H1Z',
  hexagon: 'M20 1l17 9.5v19L20 39L3 29.5v-19Z',
  octagon: 'M12 2h16l10 10v16L28 38H12L2 28V12Z',
  pentagon: 'M20 1l19 14l-7 23H8L1 15Z',
  chevron: 'M3 3h34v22L20 38L3 25Z',
  notch: 'M3 3h26l8 8v26H3Z',
  ring: 'M20 2a18 18 0 1 1 0 36a18 18 0 1 1 0-36Zm0 7a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z',
};

/** One or two letters from the team's short name: "Red Bull" → RB, "Ferrari" → F. */
export function monogram(shortName: string): string {
  const words = shortName.split(/[\s-]+/).filter(Boolean);
  if (words.length > 1) return words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
  const capitals = shortName.match(/[A-Z]/g) ?? [];
  return capitals.length > 1 ? capitals.slice(0, 2).join('') : shortName.slice(0, 1).toUpperCase();
}

/**
 * The team's badge: the player's own logo file if they added one, otherwise
 * a drawn emblem. It always sits beside the team's name, so screen readers skip it.
 */
export function TeamEmblem({ game, teamId, size = 'sm' }: { game: GameState; teamId: string; size?: 'sm' | 'lg' }) {
  const team = game.teams[teamId];
  const logo = logoFor(teamId);
  if (logo) return <img className={`team-emblem logo ${size}`} src={logo} alt="" />;

  const colour = teamColour(game, teamId);
  const field = liveryFor(colour);
  const trim = numberLivery(teamId, game.year, colour).trim;
  const shape = emblemShape(teamId);
  const letters = monogram(team?.shortName ?? teamId);
  return (
    <svg className={`team-emblem ${size}`} viewBox="0 0 40 40" aria-hidden="true">
      <path d={SHAPES[shape]} fill={field.field} stroke={trim} strokeWidth={2} fillRule="evenodd" />
      <text
        x={20}
        y={shape === 'triangle' ? 31 : 25.5}
        textAnchor="middle"
        // The ring's letters sit in its open centre, on the page ground.
        fill={shape === 'ring' ? 'var(--text)' : field.ink}
        fontSize={letters.length > 1 ? (shape === 'ring' ? 10 : 13) : 16}
      >
        {letters}
      </text>
    </svg>
  );
}
