import type { DriverStats, EngineSupplier, Team, Track, Weather } from './types';

/**
 * How well a car suits a track, 1–99. The track's weights decide which car
 * stats count, which is why a low-drag, high-power car shines at Monza and a
 * high-downforce car at Monaco.
 */
export function carScore(car: Team['car'], engine: EngineSupplier, track: Track): number {
  const w = track.weights;
  const total = w.power + w.drag + w.highSpeed + w.lowSpeed + w.traction;
  if (total <= 0) throw new Error(`Track ${track.id} has no performance weights`);
  return (
    (w.power * engine.power +
      w.drag * car.dragEfficiency +
      w.highSpeed * car.highSpeedDownforce +
      w.lowSpeed * car.lowSpeedGrip +
      w.traction * car.traction) /
    total
  );
}

export type SessionType = 'qualifying' | 'race';

/** Driver's raw-speed score for a session, 1–99. */
export function driverScore(stats: DriverStats, session: SessionType, weather: Weather): number {
  const dry =
    session === 'qualifying'
      ? 0.55 * stats.pace + 0.35 * stats.qualifying + 0.1 * stats.experience
      : 0.65 * stats.pace + 0.15 * stats.consistency + 0.12 * stats.tyreManagement + 0.08 * stats.experience;
  if (weather === 'dry') return dry;
  return 0.55 * dry + 0.45 * stats.wet;
}

/** Lap-time penalty per car-score point below 100, as a share of the base lap. */
export const CAR_GAP_PER_POINT = 0.0017;
/** Lap-time penalty per driver-score point below 100, as a share of the base lap. */
export const DRIVER_GAP_PER_POINT = 0.0003;
/** Rain slows everyone by this share of the base lap. */
export const WET_SLOWDOWN = 0.12;

/**
 * Expected clean-air lap time before tyres, fuel and random noise.
 * In the wet the car matters less and the driver more.
 */
export function idealLapTime(
  track: Track,
  car: number,
  driver: number,
  weather: Weather,
): number {
  const carFactor = weather === 'wet' ? CAR_GAP_PER_POINT * 0.75 : CAR_GAP_PER_POINT;
  const driverFactor = weather === 'wet' ? DRIVER_GAP_PER_POINT * 1.8 : DRIVER_GAP_PER_POINT;
  const wet = weather === 'wet' ? WET_SLOWDOWN : 0;
  return track.baseLapTime * (1 + wet + (100 - car) * carFactor + (100 - driver) * driverFactor);
}
