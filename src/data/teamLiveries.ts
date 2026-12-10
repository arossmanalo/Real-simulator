/**
 * How each team's race numbers and emblem are painted, by the season a
 * livery started. `base` fills the numeral, `trim` outlines it, `stripe`
 * (if any) is the slanted band behind it. These are judgement calls drawn
 * from each car's main colours, not official team artwork.
 */
export interface NumberLivery {
  base: string;
  trim: string;
  stripe: string | null;
}

export type EmblemShape =
  | 'circle'
  | 'shield'
  | 'diamond'
  | 'rake'
  | 'square'
  | 'wide-hex'
  | 'triangle'
  | 'hexagon'
  | 'octagon'
  | 'pentagon'
  | 'chevron'
  | 'notch'
  | 'ring';

interface TeamLook {
  /** Different from every team it ever shared a grid with, so initials are never the only difference. */
  shape: EmblemShape;
  liveries: [fromYear: number, NumberLivery][];
}

const WHITE = '#f4f5f7';
const BLACK = '#16181d';
const RED = '#e10600';

export const TEAM_LOOKS: Record<string, TeamLook> = {
  mercedes: {
    shape: 'circle',
    liveries: [
      [2014, { base: '#c8ccd0', trim: '#00a19c', stripe: null }],
      [2020, { base: '#00a19c', trim: WHITE, stripe: BLACK }],
      [2022, { base: '#c8ccd0', trim: '#00a19c', stripe: null }],
      [2024, { base: '#00a19c', trim: WHITE, stripe: BLACK }],
    ],
  },
  red_bull: {
    shape: 'diamond',
    liveries: [[2014, { base: '#ffc906', trim: RED, stripe: '#1e2a4a' }]],
  },
  ferrari: {
    shape: 'shield',
    liveries: [[2014, { base: WHITE, trim: '#dc0000', stripe: '#ffeb00' }]],
  },
  mclaren: {
    shape: 'rake',
    liveries: [
      [2014, { base: '#c8ccd0', trim: RED, stripe: BLACK }],
      [2017, { base: '#ff8000', trim: BLACK, stripe: null }],
      [2018, { base: '#ff8000', trim: BLACK, stripe: '#47c7fc' }],
    ],
  },
  williams: {
    shape: 'square',
    liveries: [
      [2014, { base: WHITE, trim: '#00a3e0', stripe: RED }],
      [2019, { base: WHITE, trim: '#00a3e0', stripe: null }],
      [2020, { base: WHITE, trim: '#005aff', stripe: '#00a3e0' }],
      [2025, { base: WHITE, trim: '#1868db', stripe: '#00a3e0' }],
    ],
  },
  aston_martin: {
    shape: 'wide-hex',
    liveries: [
      [2014, { base: '#f28c28', trim: WHITE, stripe: '#00843d' }],
      [2017, { base: '#f596c8', trim: WHITE, stripe: '#0090d0' }],
      [2021, { base: '#cedc00', trim: '#00594f', stripe: '#229971' }],
    ],
  },
  racing_bulls: {
    shape: 'hexagon',
    liveries: [
      [2014, { base: WHITE, trim: '#1e3a8a', stripe: RED }],
      [2020, { base: WHITE, trim: '#2b4562', stripe: null }],
      [2024, { base: WHITE, trim: '#6692ff', stripe: RED }],
    ],
  },
  alpine: {
    shape: 'triangle',
    liveries: [
      [2014, { base: '#c9a227', trim: BLACK, stripe: null }],
      [2016, { base: '#fff500', trim: BLACK, stripe: null }],
      [2021, { base: WHITE, trim: '#0093cc', stripe: '#ff87bc' }],
    ],
  },
  audi: {
    shape: 'octagon',
    liveries: [
      [2014, { base: WHITE, trim: '#5a5f66', stripe: null }],
      [2015, { base: '#ffd500', trim: '#003d99', stripe: '#006eff' }],
      [2019, { base: WHITE, trim: '#900000', stripe: null }],
      [2024, { base: '#52e252', trim: BLACK, stripe: null }],
      [2026, { base: '#c8ccd0', trim: '#f05a28', stripe: BLACK }],
    ],
  },
  haas: {
    shape: 'pentagon',
    liveries: [[2016, { base: WHITE, trim: RED, stripe: BLACK }]],
  },
  caterham: {
    shape: 'chevron',
    liveries: [[2014, { base: '#f2c500', trim: '#0a7f3f', stripe: null }]],
  },
  manor: {
    shape: 'ring',
    liveries: [[2014, { base: WHITE, trim: '#9c1c2e', stripe: BLACK }]],
  },
  cadillac: {
    shape: 'notch',
    liveries: [[2026, { base: WHITE, trim: BLACK, stripe: '#c8a14a' }]],
  },
};

/** The look a team wears in a season; later sim seasons keep the last real one. */
export function numberLivery(teamId: string | null, year: number, fallbackColour: string): NumberLivery {
  const look = teamId ? TEAM_LOOKS[teamId] : undefined;
  if (!look) return { base: WHITE, trim: fallbackColour, stripe: null };
  let chosen = look.liveries[0]?.[1];
  for (const [from, livery] of look.liveries) if (from <= year) chosen = livery;
  return chosen ?? { base: WHITE, trim: fallbackColour, stripe: null };
}

export function emblemShape(teamId: string): EmblemShape {
  return TEAM_LOOKS[teamId]?.shape ?? 'square';
}
