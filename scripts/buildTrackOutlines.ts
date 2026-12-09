/**
 * Builds src/data/trackOutlines.ts from the GeoJSON circuit lines in
 * bacinger/f1-circuits (MIT licence, https://github.com/bacinger/f1-circuits).
 *
 * Usage: download the repository's circuits/*.geojson files and its LICENSE.md
 * into a folder, then
 *   npx tsx scripts/buildTrackOutlines.ts <folder>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Our track id to the dataset's file name. */
const SOURCES: Record<string, string> = {
  albert_park: 'au-1953',
  sepang: 'my-1999',
  bahrain: 'bh-2002',
  shanghai: 'cn-2004',
  barcelona: 'es-1991',
  monaco: 'mc-1929',
  montreal: 'ca-1978',
  red_bull_ring: 'at-1969',
  silverstone: 'gb-1948',
  hockenheim: 'de-1932',
  hungaroring: 'hu-1986',
  spa: 'be-1925',
  monza: 'it-1922',
  marina_bay: 'sg-2008',
  suzuka: 'jp-1962',
  sochi: 'ru-2014',
  cota: 'us-2012',
  interlagos: 'br-1940',
  yas_marina: 'ae-2009',
  mexico: 'mx-1962',
  baku: 'az-2016',
  paul_ricard: 'fr-1969',
  mugello: 'it-1914',
  portimao: 'pt-2008',
  nurburgring: 'de-1927',
  imola: 'it-1953',
  istanbul: 'tr-2005',
  zandvoort: 'nl-1948',
  jeddah: 'sa-2021',
  miami: 'us-2022',
  lusail: 'qa-2004',
  las_vegas: 'us-2023',
  madring: 'es-2026',
};

/** Circuits the dataset lacks, drawn with a related layout and flagged as approximate. */
const STAND_INS: Record<string, string> = {
  bahrain_outer: 'bahrain',
};

/**
 * Which way the cars go round, where we are sure of it. The dataset's point
 * order does not always follow the race, so loops running the other way are
 * reversed. Suzuka crosses itself, so its winding says nothing and it is left
 * as drawn, as are circuits missing here.
 */
const RACE_DIRECTION: Record<string, 'clockwise' | 'anticlockwise'> = {
  albert_park: 'clockwise',
  sepang: 'clockwise',
  bahrain: 'clockwise',
  shanghai: 'clockwise',
  barcelona: 'clockwise',
  monaco: 'clockwise',
  red_bull_ring: 'clockwise',
  silverstone: 'clockwise',
  hockenheim: 'clockwise',
  hungaroring: 'clockwise',
  spa: 'clockwise',
  monza: 'clockwise',
  mexico: 'clockwise',
  paul_ricard: 'clockwise',
  mugello: 'clockwise',
  portimao: 'clockwise',
  nurburgring: 'clockwise',
  zandvoort: 'clockwise',
  lusail: 'clockwise',
  marina_bay: 'anticlockwise',
  cota: 'anticlockwise',
  interlagos: 'anticlockwise',
  yas_marina: 'anticlockwise',
  baku: 'anticlockwise',
  imola: 'anticlockwise',
  istanbul: 'anticlockwise',
  jeddah: 'anticlockwise',
  miami: 'anticlockwise',
  las_vegas: 'anticlockwise',
};

/** Longest side of the normalised outline, in drawing units. */
const SIZE = 1000;
/** Points closer than this to the simplified line are dropped, in drawing units. */
const TOLERANCE = 1.5;

type Point = [number, number];

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

function readLine(folder: string, file: string): Point[] {
  const data: unknown = JSON.parse(readFileSync(join(folder, `${file}.geojson`), 'utf8'));
  const feature = isRecord(data) && Array.isArray(data.features) ? data.features[0] : undefined;
  const geometry = isRecord(feature) ? feature.geometry : undefined;
  if (!isRecord(geometry) || geometry.type !== 'LineString' || !Array.isArray(geometry.coordinates)) {
    throw new Error(`${file}: expected a LineString`);
  }
  return geometry.coordinates.map((c: unknown) => {
    if (!Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'number') {
      throw new Error(`${file}: bad coordinate`);
    }
    return [c[0], c[1]];
  });
}

/** Flat projection: fine at circuit scale. North is up. */
function project(line: Point[]): Point[] {
  const lat0 = line.reduce((s, [, lat]) => s + lat, 0) / line.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  return line.map(([lon, lat]) => [lon * k, -lat]);
}

function normalise(line: Point[]): { points: Point[]; width: number; height: number } {
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = SIZE / Math.max(maxX - minX, maxY - minY);
  return {
    points: line.map(([x, y]) => [(x - minX) * scale, (y - minY) * scale]),
    width: Math.round((maxX - minX) * scale),
    height: Math.round((maxY - minY) * scale),
  };
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length2 = dx * dx + dy * dy;
  const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Ramer–Douglas–Peucker line simplification. */
function simplify(line: Point[]): Point[] {
  if (line.length < 3) return line;
  const first = line[0];
  const last = line[line.length - 1];
  if (!first || !last) return line;
  let worst = 0;
  let index = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i];
    if (!p) continue;
    const d = distanceToSegment(p, first, last);
    if (d > worst) [worst, index] = [d, i];
  }
  if (worst <= TOLERANCE) return [first, last];
  return [...simplify(line.slice(0, index + 1)).slice(0, -1), ...simplify(line.slice(index))];
}

/** Positive when the loop runs clockwise on screen (y grows downward). */
function signedArea(line: Point[]): number {
  let area = 0;
  for (let i = 0; i < line.length; i++) {
    const a = line[i];
    const b = line[(i + 1) % line.length];
    if (a && b) area += a[0] * b[1] - b[0] * a[1];
  }
  return area / 2;
}

function build(folder: string, id: string, file: string) {
  const { points: drawn, width, height } = normalise(project(readLine(folder, file)));
  const direction = RACE_DIRECTION[id];
  const clockwise = signedArea(drawn) > 0;
  const reverse = direction !== undefined && clockwise !== (direction === 'clockwise');
  const points = reverse ? [...drawn].reverse() : drawn;
  const simple = simplify(points).map(([x, y]): Point => [Math.round(x), Math.round(y)]);
  const [first] = simple;
  const last = simple[simple.length - 1];
  // The loop closes itself in the drawing, so a repeated end point is dropped.
  if (first && last && Math.hypot(first[0] - last[0], first[1] - last[1]) < 1) simple.pop();
  return { width, height, points: simple.flat() };
}

const folder = process.argv[2];
if (!folder) throw new Error('Pass the folder holding the downloaded .geojson files');

const rows = Object.entries(SOURCES).map(([id, file]) => ({ id, approximate: false, ...build(folder, id, file) }));
for (const [id, from] of Object.entries(STAND_INS)) {
  const source = rows.find((r) => r.id === from);
  if (!source) throw new Error(`No outline for ${from}`);
  rows.push({ ...source, id, approximate: true });
}

const body = rows
  .map((r) => `  ${r.id}: { width: ${r.width}, height: ${r.height}, approximate: ${r.approximate}, points: [${r.points.join(',')}] },`)
  .join('\n');

const licence = readFileSync(join(folder, 'LICENSE.md'), 'utf8').trim().split(/\r?\n/).map((l) => ` * ${l}`.trimEnd());

writeFileSync(
  join(import.meta.dirname, '..', 'src', 'data', 'trackOutlines.ts'),
  `/**
 * Circuit outlines for the live track map, generated by
 * scripts/buildTrackOutlines.ts. Do not edit by hand.
 *
 * The loops follow the race direction where it is known. The first point is
 * not the start line: the dataset does not mark it.
 *
 * Source: bacinger/f1-circuits (https://github.com/bacinger/f1-circuits),
 * used under the MIT licence:
 *
${licence.join('\n')}
 */

export interface TrackOutline {
  width: number;
  height: number;
  /** True when the real layout is missing and a related one stands in. */
  approximate: boolean;
  /** x, y pairs, flattened, in drawing units. */
  points: number[];
}

export const TRACK_OUTLINES: Record<string, TrackOutline> = {
${body}
};
`,
);
console.log(`Wrote ${rows.length} outlines`);
