import type { CarStatKey, DriverStatKey, DriverStatus } from '../sim/types';

export const CAR_LABELS: Record<CarStatKey, string> = {
  highSpeedDownforce: 'Fast corners',
  lowSpeedGrip: 'Slow corners',
  traction: 'Traction',
  dragEfficiency: 'Top speed',
  tyreWear: 'Tyre wear',
  reliability: 'Reliability',
  pitCrew: 'Pit crew',
};

export const DRIVER_STAT_LABELS: Record<DriverStatKey, string> = {
  pace: 'Pace',
  qualifying: 'Qualifying',
  racecraft: 'Racecraft',
  defending: 'Defending',
  consistency: 'Consistency',
  tyreManagement: 'Tyre management',
  wet: 'Wet weather',
  starts: 'Starts',
  experience: 'Experience',
};

export const STATUS_LABELS: Record<DriverStatus, string> = {
  racing: 'Race driver',
  reserve: 'Reserve',
  junior: 'Junior',
  free: 'Free agent',
  retired: 'Retired',
};
