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
  starts: 'Launch',
  experience: 'Experience',
};

/** Three-letter column heads for the stat tables, with the key printed under each table. */
export const DRIVER_STAT_SHORT: Record<DriverStatKey, string> = {
  pace: 'PAC',
  qualifying: 'QUA',
  racecraft: 'RAC',
  defending: 'DEF',
  consistency: 'CON',
  tyreManagement: 'TYR',
  wet: 'WET',
  starts: 'LAU',
  experience: 'EXP',
};

export const STATUS_LABELS: Record<DriverStatus, string> = {
  racing: 'Race driver',
  reserve: 'Reserve',
  junior: 'Junior',
  free: 'Free agent',
  retired: 'Retired',
};
