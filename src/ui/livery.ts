import { createContext, useContext, useEffect, type CSSProperties } from 'react';
import { activeContracts } from '../sim/entrants';
import { expectedPositions } from '../sim/manager';
import { driverStandings } from '../sim/standings';
import type { GameState } from '../sim/types';

const NEUTRAL = '#9aa1b0';
const GROUND = '#0d0f14';
const INK_DARK = '#0d0f14';
const INK_LIGHT = '#f4f5f7';
/** Team colour used as text on the dark ground must read as body text. */
const TEXT_CONTRAST = 4.5;
/** Below this contrast with white ink a team colour is near-white and would pass for body text. */
const NEAR_WHITE = 1.6;
/** How much of a near-white colour its darker second tone keeps. */
const SECOND_TONE = 0.68;

type Rgb = [number, number, number];

function parse(hex: string): Rgb | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return null;
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

export function contrast(a: string, b: string): number {
  const ra = parse(a);
  const rb = parse(b);
  if (!ra || !rb) return 1;
  const [hi, lo] = [luminance(ra), luminance(rb)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

export interface Livery {
  /** The team colour as a field. */
  field: string;
  /** Text and icons set on the field. */
  ink: string;
  /** The team colour lifted until it reads as text on the dark ground. */
  text: string;
}

export function liveryFor(colour: string | null | undefined): Livery {
  const base = colour && parse(colour) ? colour : NEUTRAL;
  const dark = contrast(base, INK_DARK);
  const light = contrast(base, INK_LIGHT);
  // Mid-tone colours (some blues) reach neither ink at 4.5:1; those take the
  // light ink and a field deepened just enough for it, so rail labels stay readable.
  const ink = dark >= light && dark >= TEXT_CONTRAST ? INK_DARK : INK_LIGHT;
  const rgb = parse(base);
  let field = base;
  for (let step = 1; rgb && contrast(field, ink) < TEXT_CONTRAST && step <= 10; step++) {
    const keep = 1 - step / 20;
    field = toHex([rgb[0] * keep, rgb[1] * keep, rgb[2] * keep]);
  }
  let text = base;
  for (let step = 1; rgb && contrast(text, GROUND) < TEXT_CONTRAST && step <= 10; step++) {
    const mix = step / 10;
    text = toHex([rgb[0] + (255 - rgb[0]) * mix, rgb[1] + (255 - rgb[1]) * mix, rgb[2] + (255 - rgb[2]) * mix]);
  }
  // A near-white team's numerals and stat bars take a darker tone of its colour, so they still
  // read as the team's mark and not as plain text; the field keeps the real colour.
  if (rgb && light < NEAR_WHITE) {
    const tone = toHex([rgb[0] * SECOND_TONE, rgb[1] * SECOND_TONE, rgb[2] * SECOND_TONE]);
    if (contrast(tone, GROUND) >= TEXT_CONTRAST) text = tone;
  }
  return { field, ink, text };
}

declare module 'react' {
  interface CSSProperties {
    '--team'?: string;
    '--team-ink'?: string;
    '--team-text'?: string;
  }
}

export function liveryStyle(livery: Livery): CSSProperties {
  return { '--team': livery.field, '--team-ink': livery.ink, '--team-text': livery.text };
}

/**
 * Whose colours the game wears: the player's team in manager and career
 * modes, otherwise the championship leader's (or, before any race, the
 * reigning constructors' champion's).
 */
export function homeTeamId(game: GameState): string | null {
  if (game.mode === 'manager') return game.manager?.teamId ?? null;
  if (game.mode === 'career' && game.career) {
    const id = game.career.driverId;
    const seat = activeContracts(game, 'race').find((c) => c.driverId === id) ?? activeContracts(game, 'reserve').find((c) => c.driverId === id);
    if (seat) return seat.teamId;
  }
  const leader = driverStandings(game.results)[0];
  if (leader) {
    for (let i = game.results.length - 1; i >= 0; i--) {
      const entry = game.results[i]?.race.entries.find((e) => e.driverId === leader.id);
      if (entry) return entry.teamId;
    }
  }
  const champions = game.history[game.history.length - 1]?.constructorStandings[0]?.id;
  if (champions && game.teams[champions]?.active) return champions;
  for (const [teamId, position] of expectedPositions(game)) if (position === 1) return teamId;
  return null;
}

/** Lets a page dress the shell in another team's colours while it is open. */
export const LiveryContext = createContext<(teamId: string | null) => void>(() => undefined);

export function useLiveryOverride(teamId: string | null) {
  const set = useContext(LiveryContext);
  useEffect(() => {
    set(teamId);
    return () => set(null);
  }, [set, teamId]);
}
