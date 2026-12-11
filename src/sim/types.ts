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
  /** Race head-to-heads with each teammate that season. Missing in seasons recorded before it was kept. */
  teammates?: TeammateRecord[];
}

/** How a driver did against one teammate over a season: races both finished in the same team. */
export interface TeammateRecord {
  driverId: string;
  races: number;
  /** Races the driver finished ahead of this teammate. */
  ahead: number;
}

export interface Driver {
  id: string;
  firstName: string;
  lastName: string;
  /** Three-letter timing-screen code. */
  code: string;
  /** Permanent race number, 2–99. Who shows 1 is GameState.numberOne. */
  number: number;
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
  /** The driver has priority over their teammate on strategy and new parts. */
  numberOne?: boolean;
  /** A better team may buy the driver out of this deal. */
  releaseClause?: boolean;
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

/** One driver's practice session: best lap and how many laps they ran. */
export interface PracticeEntry {
  driverId: string;
  teamId: string;
  position: number;
  bestLap: number;
  laps: number;
}

export interface PracticeResult {
  /** 1, 2 or 3, as in FP1–FP3. */
  number: number;
  weather: Weather;
  entries: PracticeEntry[];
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
  | 'teamOrder'
  | 'teamOrderIgnored'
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
  /** Practice sessions that were run; skipped ones are absent. */
  practice: PracticeResult[];
  sprintQualifying: QualifyingResult | null;
  sprint: RaceRecord | null;
  qualifying: QualifyingResult;
  race: RaceRecord;
}

export type SessionId = 'fp1' | 'fp2' | 'fp3' | 'sprintQualifying' | 'sprint' | 'qualifying' | 'race';

/**
 * Per-weekend randomness: how well each team nailed the setup and how sharp
 * each driver is. This is a large part of why the fastest car does not win
 * every race.
 */
export interface WeekendForm {
  /** Car-score points added to each team, keyed by team id. */
  setup: Record<string, number>;
  /** Driver-score points added to each driver, keyed by driver id. */
  driver: Record<string, number>;
}

/** Sessions of a weekend run so far. Sessions still to come are null or missing. */
export interface WeekendSessions {
  practice: PracticeResult[];
  sprintQualifying: QualifyingResult | null;
  sprint: RaceRecord | null;
  qualifying: QualifyingResult | null;
  race: RaceRecord | null;
}

/** A weekend the player is stepping through one session at a time. */
export interface WeekendInProgress extends WeekendSessions {
  round: number;
  form: WeekendForm;
  /** Practice sessions each player car has spent on a focus so far, keyed by driver id. */
  prep?: Record<string, WeekendPrep>;
  /** Sessions finished or skipped, in running order. */
  done: SessionId[];
  /**
   * A session already simulated that the player is watching live. Its result
   * stays hidden until the replay ends or the player reveals it.
   */
  watching: SessionId | null;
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

export type GameMode = 'watch' | 'manager' | 'career';

/** Skills a career driver can train; experience only comes from racing. */
export type TrainableStat = Exclude<DriverStatKey, 'experience'>;

export type PacePlan = 'push' | 'balanced' | 'conserve';
export type StopPlan = 'auto' | 'one' | 'two';

/** Pre-race instructions for one car: how hard to drive and how many stops to plan. */
export interface RaceCall {
  pace: PacePlan;
  stops: StopPlan;
}

/** What the career driver works on in practice. Each focus trades one part of the weekend for another. */
export type PracticeFocus = 'balanced' | 'qualifying' | 'race' | 'tyres';
/** How hard the career driver pushes on a qualifying lap. */
export type QualifyingApproach = 'safe' | 'normal' | 'risky';

export interface WeekendPlan {
  practice: PracticeFocus;
  qualifying: QualifyingApproach;
}

/** Practice sessions run with each focus this weekend. */
export type WeekendPrep = Partial<Record<Exclude<PracticeFocus, 'balanced'>, number>>;

/** The career driver's standing answer when the team asks them to let their teammate by. */
export type TeamOrderReply = 'obey' | 'ignore';

/** How the career driver gets on with their current teammate. */
export interface TeammateBond {
  driverId: string;
  /** 0–100; 50 is neutral. A teammate below the obeying threshold ignores orders in the player's favour. */
  score: number;
}

export type PressTopic = 'win' | 'podium' | 'crash' | 'orders' | 'beaten' | 'slump';

/** A question from the press after a race, waiting for the career driver's answer. */
export interface PressQuestion {
  year: number;
  /** Round number of the race it is about. */
  round: number;
  topic: PressTopic;
}

/** What the career driver does once they retire at the end of the season. */
export type RetirementPlan = 'manager' | 'watch';

/** The player as a team principal. */
export interface ManagerState {
  name: string;
  /** Team the player runs; null while out of a job. */
  teamId: string | null;
  /** Season the player took charge of their current team. */
  sinceYear: number;
  /** 0–100. How highly the paddock rates the player as a manager. */
  reputation: number;
  /** 0–100. The board's patience; the player is sacked when it runs out. */
  confidence: number;
  /** Constructors' position the board expects this season, set when the season starts. */
  expectedPosition: number | null;
  /** Car area the player wants upgrades aimed at; null lets the engineers choose. */
  devFocus: CarStatKey | null;
  /** Teams offering the player a job, by id. */
  offers: string[];
}

/** A team's offer of a race seat to the career driver for the coming season. */
export interface CareerOffer {
  teamId: string;
  role: ContractRole;
  /** Seasons covered: from next season, or after this one for a mid-season move. */
  years: number;
  salaryK: number;
  /**
   * A mid-season promotion: the race driver this seat is taken from straight
   * away. Absent for a deal that starts next season.
   */
  replaces?: string;
  /** Number-one status over the teammate, if agreed in talks. */
  numberOne?: boolean;
  /** A release clause, if agreed in talks. */
  releaseClause?: boolean;
  /** Counter-offers already put to the team. */
  talks?: number;
}

export type ObjectiveKind = 'teammate' | 'points' | 'q3' | 'finishes';

export interface CareerObjective {
  kind: ObjectiveKind;
  /** Head-to-head share for 'teammate' (0–1); a count of points, Q3 appearances or finishes otherwise. */
  target: number;
}

/** What a team expects of the career driver for the rest of a season. */
export interface CareerTargets {
  teamId: string;
  year: number;
  /** Index of the first race the targets cover. */
  fromRound: number;
  /** Where the team expected to finish when it set the targets. */
  expectedPosition: number;
  objectives: CareerObjective[];
}

export type FeederSeries = 'f3' | 'f2';

/** One car in a feeder series. */
export interface FeederEntrant {
  id: string;
  name: string;
  /** A driver in the save; absent for a series regular who exists only in the series. */
  driverId?: string;
  /** A series regular's rating; drivers in the save race on their current overall. */
  rating: number;
  points: number;
}

/** The feeder season the career driver is racing. */
export interface FeederSeason {
  series: FeederSeries;
  year: number;
  entrants: FeederEntrant[];
  /** The career driver's finishing position each round; 0 for a retirement. */
  results: number[];
}

export interface FeederRecord {
  series: FeederSeries;
  year: number;
  position: number;
  points: number;
}

/** The player as one driver. */
export interface CareerState {
  driverId: string;
  /** Skill the driver works on over the winter; null spreads training evenly. */
  trainingFocus: TrainableStat | null;
  /** Offers on the table: mid-season promotions and deals for next season. */
  offers: CareerOffer[];
  /** Teams whose offer for next season was turned down this season; they do not call again. */
  declined?: string[];
  /**
   * Teams whose mid-season promotion was turned down or left to lapse, with
   * the round index from which they may ask again.
   */
  promotionCooldowns?: Record<string, number>;
  /** The current team's objectives; null without a race seat. */
  targets?: CareerTargets | null;
  /** The current team's confidence in the driver, 0–100. */
  confidence?: number;
  /** The feeder season under way; null when not racing in one. */
  feeder?: FeederSeason | null;
  /** Final standings of past feeder seasons. */
  feederHistory?: FeederRecord[];
  /** Practice focus and qualifying approach, kept for every weekend until changed. Missing means balanced and normal. */
  weekendPlan?: WeekendPlan;
  /** Missing means obey. */
  teamOrders?: TeamOrderReply;
  /** Missing until the driver has raced alongside a teammate. */
  teammate?: TeammateBond;
  /** 0–100. How the paddock and press rate the driver; raises offers and pay. Missing until first worked out. */
  reputation?: number;
  /** The latest unanswered press question; a newer one replaces it. */
  press?: PressQuestion | null;
  /** Set when the driver will retire at the end of this season. */
  retirement?: RetirementPlan | null;
}

/** A career driver who retired, kept so their record stays easy to find. */
export interface RetiredCareer {
  driverId: string;
  /** Last season raced. */
  year: number;
}

export const SAVE_VERSION = 4;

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
  /** The next weekend, while the player is part-way through it. */
  weekend: WeekendInProgress | null;
  mode: GameMode;
  manager: ManagerState | null;
  career: CareerState | null;
  /** Standing race instructions the player gave, keyed by driver id. Cars without one run the default plan. */
  raceCalls: Record<string, RaceCall>;
  /** The reigning champion racing with number 1 this season, or null if nobody is. */
  numberOne: string | null;
  /**
   * God mode switched on in a career or manager save, where it starts off
   * so the game stays fair. Watch saves always have it. Missing means off.
   */
  godMode?: boolean;
  /** Career drivers the player retired in this save, oldest first. */
  retiredCareers?: RetiredCareer[];
}
