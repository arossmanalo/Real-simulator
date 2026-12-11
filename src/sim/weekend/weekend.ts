import type { SeasonRules } from '../rules';
import type { Rng } from '../rng';
import type {
  CalendarRound,
  RaceRecord,
  SessionId,
  Track,
  Weather,
  WeekendForm,
  WeekendInProgress,
  WeekendResult,
  WeekendSessions,
} from '../types';
import { rollWeekendForm, type Entrant } from './entrant';
import { runPractice } from './practice';
import { runQualifying } from './qualifying';
import { simulateRace } from './race';
import { addPrep } from './weekendPlan';

export interface WeekendInput {
  round: CalendarRound;
  track: Track;
  entrants: Entrant[];
  rules: SeasonRules;
  isFinalRound: boolean;
  /** Forces the weather for every session (god mode). */
  weatherOverride: Weather | null;
  rng: Rng;
}

/** A finisher must complete this share of the distance to be classified. */
const CLASSIFIED_SHARE = 0.9;

function sessionWeather(track: Track, override: Weather | null, rng: Rng): Weather {
  if (override) return override;
  return rng.chance(track.rainChance) ? 'wet' : 'dry';
}

/** Weather for each lap: dry, wet throughout (maybe drying), or a passing shower. */
export function raceWeatherPlan(laps: number, track: Track, override: Weather | null, rng: Rng): Weather[] {
  const plan: Weather[] = Array.from({ length: laps }, () => override ?? 'dry');
  if (override) return plan;
  const roll = rng.next();
  if (roll < track.rainChance * 0.45) {
    const dryFrom = rng.chance(0.5) ? Math.floor(laps * rng.range(0.4, 0.8)) : laps;
    for (let i = 0; i < laps; i++) plan[i] = i < dryFrom ? 'wet' : 'dry';
  } else if (roll < track.rainChance) {
    const start = Math.floor(laps * rng.range(0.2, 0.7));
    const length = rng.int(5, 15);
    for (let i = start; i < Math.min(laps, start + length); i++) plan[i] = 'wet';
  }
  return plan;
}

export function awardPoints(
  record: RaceRecord,
  table: number[],
  fastestLapPoint: boolean,
  multiplier: number,
): void {
  for (const entry of record.entries) {
    const classified = entry.lapsCompleted >= Math.ceil(record.laps * CLASSIFIED_SHARE);
    const base = classified ? (table[entry.position - 1] ?? 0) : 0;
    const bonus = fastestLapPoint && entry.fastestLap && classified && entry.position <= 10 ? 1 : 0;
    entry.points = (base + bonus) * multiplier;
  }
}

export function sprintLaps(raceLaps: number): number {
  return Math.round(raceLaps / 3);
}

/** The weekend timetable for a round, in running order. */
export function weekendSessions(round: CalendarRound, rules: SeasonRules): SessionId[] {
  if (!round.sprint || rules.sprintFormat === 'none') return ['fp1', 'fp2', 'fp3', 'qualifying', 'race'];
  if (rules.sprintFormat === 'sprintSetsGrid') return ['fp1', 'qualifying', 'fp2', 'sprint', 'race'];
  // 2023 ran Friday qualifying before Saturday's shootout; from 2024 the sprint comes first.
  if (rules.year === 2023) return ['fp1', 'qualifying', 'sprintQualifying', 'sprint', 'race'];
  return ['fp1', 'sprintQualifying', 'sprint', 'qualifying', 'race'];
}

export function emptySessions(): WeekendSessions {
  return { practice: [], sprintQualifying: null, sprint: null, qualifying: null, race: null };
}

/**
 * Lines the cars up in the given order. A driver entered after that session
 * ran (a god-mode swap mid-weekend) starts from the back.
 */
function gridFrom(order: string[], entrants: Entrant[]): Entrant[] {
  const byId = new Map(entrants.map((e) => [e.driver.id, e]));
  const placed = order.flatMap((id) => byId.get(id) ?? []);
  const late = entrants.filter((e) => !order.includes(e.driver.id));
  return [...placed, ...late];
}

function orderOf(session: { entries: { driverId: string }[] } | null, needed: string): string[] {
  if (!session) throw new Error(`The ${needed} has to run before this session`);
  return session.entries.map((e) => e.driverId);
}

type SessionStore = WeekendSessions & Pick<WeekendInProgress, 'prep'>;

/** The entrants with the practice work each has done so far this weekend. */
function withPrep(entrants: Entrant[], prep: SessionStore['prep']): Entrant[] {
  if (!prep) return entrants;
  return entrants.map((e) => {
    const done = prep[e.driver.id];
    return done ? { ...e, prep: done } : e;
  });
}

/** Practice work is banked as each session runs, so changing the focus later does not rewrite it. */
function recordPrep(entrants: Entrant[], sessions: SessionStore): void {
  for (const e of entrants) {
    const focus = e.plan?.practice;
    if (!focus || focus === 'balanced') continue;
    const prep = sessions.prep ?? {};
    prep[e.driver.id] = addPrep(prep[e.driver.id] ?? {}, focus);
    sessions.prep = prep;
  }
}

/** Runs one session and stores its result in `sessions`. */
export function runSession(
  id: SessionId,
  input: WeekendInput,
  form: WeekendForm,
  sessions: SessionStore,
): void {
  const { round, track, rules, rng, weatherOverride } = input;
  const entrants = withPrep(input.entrants, sessions.prep);

  switch (id) {
    case 'fp1':
    case 'fp2':
    case 'fp3': {
      const number = Number(id.slice(2));
      const weather = sessionWeather(track, weatherOverride, rng);
      sessions.practice.push(runPractice(number, entrants, track, weather, form, rng));
      recordPrep(entrants, sessions);
      return;
    }
    case 'qualifying':
    case 'sprintQualifying': {
      const weather = sessionWeather(track, weatherOverride, rng);
      sessions[id] = runQualifying(id, entrants, track, weather, form, rng);
      return;
    }
    case 'sprint': {
      const gridOrder = rules.sprintFormat === 'shootout'
        ? orderOf(sessions.sprintQualifying, 'sprint shootout')
        : orderOf(sessions.qualifying, 'qualifying');
      const laps = sprintLaps(track.laps);
      const sprint = simulateRace({
        kind: 'sprint',
        laps,
        grid: gridFrom(gridOrder, entrants),
        track,
        weatherByLap: raceWeatherPlan(laps, track, weatherOverride, rng),
        form,
        overtakeAid: true,
        rng,
      });
      awardPoints(sprint, rules.sprintPoints, false, 1);
      sessions.sprint = sprint;
      return;
    }
    case 'race': {
      const gridOrder = round.sprint && rules.sprintFormat === 'sprintSetsGrid'
        ? orderOf(sessions.sprint, 'sprint')
        : orderOf(sessions.qualifying, 'qualifying');
      const race = simulateRace({
        kind: 'race',
        laps: track.laps,
        grid: gridFrom(gridOrder, entrants),
        track,
        weatherByLap: raceWeatherPlan(track.laps, track, weatherOverride, rng),
        form,
        overtakeAid: true,
        rng,
      });
      const multiplier = rules.doublePointsFinal && input.isFinalRound ? 2 : 1;
      awardPoints(race, rules.racePoints, rules.fastestLapPoint, multiplier);
      sessions.race = race;
      return;
    }
  }
}

/** Packs a weekend whose qualifying and race have both run into its stored result. */
export function weekendResult(round: CalendarRound, sessions: WeekendSessions): WeekendResult {
  const { qualifying, race } = sessions;
  if (!qualifying || !race) throw new Error(`Round ${round.round} cannot finish before qualifying and the race`);
  return {
    round: round.round,
    trackId: round.trackId,
    practice: sessions.practice,
    sprintQualifying: sessions.sprintQualifying,
    sprint: sessions.sprint,
    qualifying,
    race,
  };
}

/** Runs every session of a weekend in one go. */
export function runWeekend(input: WeekendInput): WeekendResult {
  const form = rollWeekendForm(input.entrants, input.rng);
  const sessions = emptySessions();
  for (const id of weekendSessions(input.round, input.rules)) runSession(id, input, form, sessions);
  return weekendResult(input.round, sessions);
}
