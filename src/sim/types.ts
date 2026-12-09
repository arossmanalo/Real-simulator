/**
 * Domain model. Everything stored in a save is declared here. Values that can
 * be computed from these (overall ratings, standings, car-to-track fit) are
 * never stored.
 */

export const DRIVER_STAT_KEYS = [
  'pace',
  'qualifying',
  'racecraft',
  'defending',
  'consistency',
  'tyreManagement',
  'wet',
  'starts',
  'experience',
] as const;
export type DriverStatKey = (typeof DRIVER_STAT_KEYS)[number];
/** Visible driver ratings, 1–99. */
export type DriverStats = Record<DriverStatKey, number>;

/** Ratings the player cannot see without god mode. */
export interface DriverHidden {
  /** Ceiling the driver's overall can grow toward, 1–99. */
  potential: number;
  /** Age at which raw speed peaks. */
  peakAge: number;
  /** Rating points lost per year once past the peak plateau. */
  declineRate: number;
  /** 1–99. Raises both overtake attempts and incident risk. */
  aggression: number;
  /**
   * Driver-score points added for the current season only, rerolled every
   * year, so the same teammate is not always ahead.
   */
  seasonForm: number;
}

export type DriverStatus = 'racing' | 'reserve' | 'junior' | 'free' | 'retired';

export interface CareerSeason {
  year: number;
  teamId: string | null;
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  points: number;
  championshipPosition: number | null;
}

export interface Driver {
  id: string;
  firstName: string;
  lastName: string;
  /** Three-letter timing-screen code. */
  code: string;
  nationality: string;
  /** ISO date, YYYY-MM-DD. */
  birthDate: string;
  isReal: boolean;
  status: DriverStatus;
  stats: DriverStats;
  hidden: DriverHidden;
  /** 0–100. Low morale makes a driver keener to leave. */
  morale: number;
  /** Consecutive seasons spent without a race seat. */
  seasonsWithoutSeat: number;
  /** One row per finished season the driver was in the sim. */
  career: CareerSeason[];
}

export const CAR_STAT_KEYS = [
  'highSpeedDownforce',
  'lowSpeedGrip',
  'traction',
  'dragEfficiency',
  'tyreWear',
  'reliability',
  'pitCrew',
] as const;
export type CarStatKey = (typeof CAR_STAT_KEYS)[number];
/** Chassis ratings, 1–99. Engine power lives on the EngineSupplier. */
export type CarStats = Record<CarStatKey, number>;

export interface EngineSupplier {
  id: string;
  name: string;
  /** 1–99. */
  power: number;
  /** 1–99. */
  reliability: number;
}

export interface UpgradeRecord {
  year: number;
  round: number;
  area: CarStatKey | 'power';
  delta: number;
  note: string;
}

export interface Team {
  /** Lineage id: stays the same across renames (Toro Rosso → Racing Bulls). */
  id: string;
  name: string;
  shortName: string;
  /** Hex colour used for accents. */
  colour: string;
  engineId: string;
  /** Yearly budget in whole millions of USD. */
  budgetM: number;
  /** 1–99. Draws drivers and sponsors. */
  reputation: number;
  /** Lineage id of the parent team for driver promotions, if any. */
  juniorOf: string | null;
  staff: { technical: number; operations: number };
  car: CarStats;
  /**
   * Share of development effort already moved to next year's car (0–1).
   * Only meaningful in the season before a regulation reset.
   */
  nextYearFocus: number;
  /** Development points banked toward the next upgrade package. */
  devBank: number;
  upgrades: UpgradeRecord[];
  active: boolean;
}

export type ContractRole = 'race' | 'reserve';

export interface Contract {
  id: string;
  driverId: string;
  teamId: string;
  role: ContractRole;
  startYear: number;
  /** Last season covered (inclusive). */
  endYear: number;
  /** Yearly salary in whole thousands of USD. */
  salaryK: number;
}

export interface TrackWeights {
  power: number;
  drag: number;
  highSpeed: number;
  lowSpeed: number;
  traction: number;
}

export interface Track {
  id: string;
  name: string;
  country: string;
  laps: number;
  /** Representative dry race lap in seconds. */
  baseLapTime: number;
  /** Time lost driving through the pit lane, seconds. */
  pitLoss: number;
  weights: TrackWeights;
  /** 0–1, how hard the surface is on tyres. */
  tyreWear: number;
  /** 0–1, how easy it is to pass (Monaco ~0.05, Bahrain ~0.8). */
  overtaking: number;
  /** Probability that at least one safety car period happens. */
  safetyCarRate: number;
  /** Probability of rain during the weekend. */
  rainChance: number;
  street: boolean;
}

export interface CalendarRound {
  round: number;
  trackId: string;
  name: string;
  sprint: boolean;
}

export type Weather = 'dry' | 'wet';

export interface QualifyingEntry {
  driverId: string;
  teamId: string;
  position: number;
  /** Best lap in each segment, seconds; null if the driver did not take part. */
  q1: number | null;
  q2: number | null;
  q3: number | null;
}

export interface QualifyingResult {
  kind: 'qualifying' | 'sprintQualifying';
  weather: Weather;
  entries: QualifyingEntry[];
}

export type FinishStatus = 'finished' | 'dnf';

export interface RaceEntry {
  driverId: string;
  teamId: string;
  grid: number;
  position: number;
  status: FinishStatus;
  lapsCompleted: number;
  /** Total race time in seconds for finishers; time at retirement otherwise. */
  totalTime: number;
  points: number;
  bestLap: number | null;
  fastestLap: boolean;
  pitStops: number;
  retirementReason: string | null;
}

export type RaceEventKind =
  | 'start'
  | 'overtake'
  | 'pit'
  | 'mechanical'
  | 'crash'
  | 'collision'
  | 'safetyCar'
  | 'virtualSafetyCar'
  | 'greenFlag'
  | 'rain'
  | 'drying'
  | 'fastestLap'
  | 'finish';

export interface RaceEvent {
  lap: number;
  kind: RaceEventKind;
  text: string;
  driverIds: string[];
}

export type TrackStatus = 'green' | 'safetyCar' | 'virtualSafetyCar';

/** Running order at the end of one lap, for charts and live playback. */
export interface LapSnapshot {
  lap: number;
  order: string[];
  /** Gap to leader in seconds, aligned with order. */
  gaps: number[];
  status: TrackStatus;
  weather: Weather;
}

export interface RaceRecord {
  kind: 'sprint' | 'race';
  laps: number;
  weather: Weather;
  entries: RaceEntry[];
  events: RaceEvent[];
  lapChart: LapSnapshot[];
}

export interface WeekendResult {
  round: number;
  trackId: string;
  sprintQualifying: QualifyingResult | null;
  sprint: RaceRecord | null;
  qualifying: QualifyingResult;
  race: RaceRecord;
}

export interface StandingRow {
  id: string;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
  /** Count of finishes in each position, used for tie-breaks. */
  finishCounts: number[];
}

export interface SeasonSummary {
  year: number;
  driverStandings: (StandingRow & { teamId: string | null })[];
  constructorStandings: StandingRow[];
  winners: { round: number; trackId: string; name: string; driverId: string; teamId: string; poleId: string }[];
  teamNames: Record<string, string>;
}

export type NewsKind =
  | 'race'
  | 'upgrade'
  | 'contract'
  | 'transfer'
  | 'drop'
  | 'retirement'
  | 'rookie'
  | 'regulation'
  | 'team'
  | 'godMode';

export interface NewsItem {
  id: number;
  year: number;
  /** Rounds completed in that year when the news broke (0 = pre-season, rounds + 1 = winter). */
  round: number;
  kind: NewsKind;
  text: string;
  driverIds: string[];
  teamIds: string[];
}

export const SAVE_VERSION = 1;

export interface GameState {
  version: typeof SAVE_VERSION;
  id: string;
  name: string;
  createdAt: string;
  seed: number;
  rngState: number;
  startYear: number;
  year: number;
  /** Index into calendar of the next weekend to run. Equal to length when the season is done. */
  nextRound: number;
  drivers: Record<string, Driver>;
  teams: Record<string, Team>;
  engines: Record<string, EngineSupplier>;
  contracts: Contract[];
  calendar: CalendarRound[];
  results: WeekendResult[];
  history: SeasonSummary[];
  news: NewsItem[];
  nextNewsId: number;
  /** God-mode weather overrides for upcoming rounds, keyed by round number. */
  weatherOverrides: Record<number, Weather>;
}
