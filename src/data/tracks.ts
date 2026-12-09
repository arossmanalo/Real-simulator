import type { Track, TrackWeights } from '../sim/types';

/**
 * Every circuit used from 2014 to 2026. Weights say which car traits decide
 * lap time there: power (engine), drag (top speed), highSpeed (fast-corner
 * downforce), lowSpeed (slow-corner grip), traction (corner exits).
 * Ratings are judgement calls tuned for the sim, not measured data.
 */
interface TrackRow {
  id: string;
  name: string;
  country: string;
  laps: number;
  baseLapTime: number;
  pitLoss: number;
  /** power, drag, highSpeed, lowSpeed, traction */
  weights: [number, number, number, number, number];
  tyreWear: number;
  overtaking: number;
  safetyCarRate: number;
  rainChance: number;
  street?: boolean;
}

const rows: TrackRow[] = [
  { id: 'albert_park', name: 'Albert Park', country: 'Australia', laps: 58, baseLapTime: 82, pitLoss: 19, weights: [1, 1, 1.5, 1.5, 1.2], tyreWear: 0.45, overtaking: 0.45, safetyCarRate: 0.6, rainChance: 0.15, street: true },
  { id: 'sepang', name: 'Sepang International Circuit', country: 'Malaysia', laps: 56, baseLapTime: 99, pitLoss: 21, weights: [1.2, 1, 2, 1, 1.2], tyreWear: 0.75, overtaking: 0.75, safetyCarRate: 0.3, rainChance: 0.45 },
  { id: 'bahrain', name: 'Bahrain International Circuit', country: 'Bahrain', laps: 57, baseLapTime: 96, pitLoss: 23, weights: [1.3, 1, 1, 1.2, 1.8], tyreWear: 0.8, overtaking: 0.8, safetyCarRate: 0.35, rainChance: 0.02 },
  { id: 'bahrain_outer', name: 'Bahrain Outer Circuit', country: 'Bahrain', laps: 87, baseLapTime: 57.5, pitLoss: 22, weights: [2, 1.5, 1, 0.5, 1.2], tyreWear: 0.5, overtaking: 0.7, safetyCarRate: 0.5, rainChance: 0.02 },
  { id: 'shanghai', name: 'Shanghai International Circuit', country: 'China', laps: 56, baseLapTime: 98, pitLoss: 22, weights: [1.3, 1.4, 1.3, 1.2, 1.2], tyreWear: 0.7, overtaking: 0.7, safetyCarRate: 0.35, rainChance: 0.2 },
  { id: 'barcelona', name: 'Circuit de Barcelona-Catalunya', country: 'Spain', laps: 66, baseLapTime: 81, pitLoss: 22, weights: [1, 0.8, 2.2, 1.2, 1], tyreWear: 0.75, overtaking: 0.3, safetyCarRate: 0.25, rainChance: 0.08 },
  { id: 'monaco', name: 'Circuit de Monaco', country: 'Monaco', laps: 78, baseLapTime: 75, pitLoss: 20, weights: [0.3, 0.2, 0.4, 3, 2.2], tyreWear: 0.2, overtaking: 0.04, safetyCarRate: 0.6, rainChance: 0.15, street: true },
  { id: 'montreal', name: 'Circuit Gilles Villeneuve', country: 'Canada', laps: 70, baseLapTime: 76, pitLoss: 18, weights: [1.8, 1.6, 0.5, 1, 2], tyreWear: 0.5, overtaking: 0.65, safetyCarRate: 0.65, rainChance: 0.25 },
  { id: 'red_bull_ring', name: 'Red Bull Ring', country: 'Austria', laps: 71, baseLapTime: 68, pitLoss: 20, weights: [1.7, 1.3, 1.2, 0.8, 1.5], tyreWear: 0.5, overtaking: 0.7, safetyCarRate: 0.4, rainChance: 0.2 },
  { id: 'silverstone', name: 'Silverstone Circuit', country: 'United Kingdom', laps: 52, baseLapTime: 90, pitLoss: 21, weights: [1.1, 1, 2.6, 0.6, 0.8], tyreWear: 0.75, overtaking: 0.55, safetyCarRate: 0.4, rainChance: 0.3 },
  { id: 'hockenheim', name: 'Hockenheimring', country: 'Germany', laps: 67, baseLapTime: 77, pitLoss: 19, weights: [1.6, 1.3, 1, 1, 1.4], tyreWear: 0.5, overtaking: 0.65, safetyCarRate: 0.4, rainChance: 0.25 },
  { id: 'hungaroring', name: 'Hungaroring', country: 'Hungary', laps: 70, baseLapTime: 80, pitLoss: 20, weights: [0.5, 0.4, 1.2, 2.2, 1.6], tyreWear: 0.6, overtaking: 0.2, safetyCarRate: 0.3, rainChance: 0.15 },
  { id: 'spa', name: 'Circuit de Spa-Francorchamps', country: 'Belgium', laps: 44, baseLapTime: 108, pitLoss: 20, weights: [1.8, 1.6, 1.8, 0.6, 0.8], tyreWear: 0.55, overtaking: 0.7, safetyCarRate: 0.45, rainChance: 0.4 },
  { id: 'monza', name: 'Autodromo Nazionale di Monza', country: 'Italy', laps: 53, baseLapTime: 83, pitLoss: 24, weights: [3, 2.6, 0.7, 0.5, 1], tyreWear: 0.4, overtaking: 0.65, safetyCarRate: 0.4, rainChance: 0.12 },
  { id: 'marina_bay', name: 'Marina Bay Street Circuit', country: 'Singapore', laps: 62, baseLapTime: 102, pitLoss: 28, weights: [0.4, 0.3, 0.5, 2.6, 2.2], tyreWear: 0.5, overtaking: 0.15, safetyCarRate: 0.85, rainChance: 0.2, street: true },
  { id: 'suzuka', name: 'Suzuka Circuit', country: 'Japan', laps: 53, baseLapTime: 94, pitLoss: 22, weights: [1.1, 1, 2.6, 0.8, 0.8], tyreWear: 0.65, overtaking: 0.35, safetyCarRate: 0.35, rainChance: 0.3 },
  { id: 'sochi', name: 'Sochi Autodrom', country: 'Russia', laps: 53, baseLapTime: 98, pitLoss: 26, weights: [1.6, 1.4, 0.8, 1.2, 1.3], tyreWear: 0.25, overtaking: 0.45, safetyCarRate: 0.45, rainChance: 0.1, street: true },
  { id: 'cota', name: 'Circuit of the Americas', country: 'United States', laps: 56, baseLapTime: 98, pitLoss: 21, weights: [1.2, 1.1, 1.8, 1.2, 1.2], tyreWear: 0.65, overtaking: 0.7, safetyCarRate: 0.4, rainChance: 0.1 },
  { id: 'interlagos', name: 'Autódromo José Carlos Pace', country: 'Brazil', laps: 71, baseLapTime: 73, pitLoss: 21, weights: [1.4, 1.2, 1.2, 1.2, 1.4], tyreWear: 0.55, overtaking: 0.75, safetyCarRate: 0.55, rainChance: 0.35 },
  { id: 'yas_marina', name: 'Yas Marina Circuit', country: 'United Arab Emirates', laps: 58, baseLapTime: 98, pitLoss: 22, weights: [1.3, 1.2, 0.8, 1.5, 1.6], tyreWear: 0.4, overtaking: 0.45, safetyCarRate: 0.3, rainChance: 0.01 },
  { id: 'mexico', name: 'Autódromo Hermanos Rodríguez', country: 'Mexico', laps: 71, baseLapTime: 80, pitLoss: 22, weights: [1.6, 1.8, 0.8, 1.2, 1.4], tyreWear: 0.4, overtaking: 0.55, safetyCarRate: 0.45, rainChance: 0.1 },
  { id: 'baku', name: 'Baku City Circuit', country: 'Azerbaijan', laps: 51, baseLapTime: 106, pitLoss: 20, weights: [2.4, 2.2, 0.4, 1.8, 1.4], tyreWear: 0.35, overtaking: 0.65, safetyCarRate: 0.8, rainChance: 0.05, street: true },
  { id: 'paul_ricard', name: 'Circuit Paul Ricard', country: 'France', laps: 53, baseLapTime: 96, pitLoss: 25, weights: [1.3, 1.2, 1.6, 0.8, 1], tyreWear: 0.5, overtaking: 0.45, safetyCarRate: 0.25, rainChance: 0.1 },
  { id: 'mugello', name: 'Mugello Circuit', country: 'Italy', laps: 59, baseLapTime: 82, pitLoss: 24, weights: [1.1, 1, 2.6, 0.4, 0.8], tyreWear: 0.65, overtaking: 0.3, safetyCarRate: 0.6, rainChance: 0.1 },
  { id: 'portimao', name: 'Algarve International Circuit', country: 'Portugal', laps: 66, baseLapTime: 82, pitLoss: 20, weights: [1.2, 1, 1.6, 1, 1.2], tyreWear: 0.45, overtaking: 0.5, safetyCarRate: 0.3, rainChance: 0.1 },
  { id: 'nurburgring', name: 'Nürburgring', country: 'Germany', laps: 60, baseLapTime: 89, pitLoss: 21, weights: [1.2, 1, 1.2, 1.4, 1.2], tyreWear: 0.5, overtaking: 0.5, safetyCarRate: 0.35, rainChance: 0.35 },
  { id: 'imola', name: 'Autodromo Enzo e Dino Ferrari', country: 'Italy', laps: 63, baseLapTime: 79, pitLoss: 28, weights: [1.2, 1, 1.4, 1.2, 1.2], tyreWear: 0.45, overtaking: 0.2, safetyCarRate: 0.5, rainChance: 0.3 },
  { id: 'istanbul', name: 'Istanbul Park', country: 'Turkey', laps: 58, baseLapTime: 89, pitLoss: 21, weights: [1.3, 1.2, 1.8, 0.9, 1.2], tyreWear: 0.55, overtaking: 0.6, safetyCarRate: 0.35, rainChance: 0.2 },
  { id: 'zandvoort', name: 'Circuit Zandvoort', country: 'Netherlands', laps: 72, baseLapTime: 74, pitLoss: 21, weights: [0.8, 0.6, 2.2, 1.2, 1.2], tyreWear: 0.55, overtaking: 0.2, safetyCarRate: 0.45, rainChance: 0.25 },
  { id: 'jeddah', name: 'Jeddah Corniche Circuit', country: 'Saudi Arabia', laps: 50, baseLapTime: 93, pitLoss: 20, weights: [2.2, 2, 1.8, 0.3, 0.8], tyreWear: 0.35, overtaking: 0.6, safetyCarRate: 0.85, rainChance: 0.01, street: true },
  { id: 'miami', name: 'Miami International Autodrome', country: 'United States', laps: 57, baseLapTime: 92, pitLoss: 20, weights: [1.6, 1.6, 1, 1.4, 1.4], tyreWear: 0.5, overtaking: 0.55, safetyCarRate: 0.55, rainChance: 0.15, street: true },
  { id: 'lusail', name: 'Lusail International Circuit', country: 'Qatar', laps: 57, baseLapTime: 86, pitLoss: 25, weights: [1, 0.8, 2.6, 0.6, 0.8], tyreWear: 0.8, overtaking: 0.45, safetyCarRate: 0.3, rainChance: 0.01 },
  { id: 'las_vegas', name: 'Las Vegas Strip Circuit', country: 'United States', laps: 50, baseLapTime: 97, pitLoss: 20, weights: [2.6, 2.4, 0.4, 1.2, 1.4], tyreWear: 0.3, overtaking: 0.7, safetyCarRate: 0.5, rainChance: 0.02, street: true },
  { id: 'madring', name: 'Madring', country: 'Spain', laps: 57, baseLapTime: 90, pitLoss: 21, weights: [1.4, 1.2, 1.2, 1.4, 1.4], tyreWear: 0.45, overtaking: 0.45, safetyCarRate: 0.6, rainChance: 0.08, street: true },
];

function toTrack(row: TrackRow): Track {
  const [power, drag, highSpeed, lowSpeed, traction] = row.weights;
  const weights: TrackWeights = { power, drag, highSpeed, lowSpeed, traction };
  return {
    id: row.id,
    name: row.name,
    country: row.country,
    laps: row.laps,
    baseLapTime: row.baseLapTime,
    pitLoss: row.pitLoss,
    weights,
    tyreWear: row.tyreWear,
    overtaking: row.overtaking,
    safetyCarRate: row.safetyCarRate,
    rainChance: row.rainChance,
    street: row.street ?? false,
  };
}

export const TRACKS: Record<string, Track> = Object.fromEntries(rows.map((r) => [r.id, toTrack(r)]));

export function getTrack(id: string): Track {
  const track = TRACKS[id];
  if (!track) throw new Error(`Unknown track id "${id}"`);
  return track;
}
