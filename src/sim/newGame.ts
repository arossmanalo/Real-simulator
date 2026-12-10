import { buildDriver, DRIVER_PROFILES, isInPool } from '../data/drivers';
import { SEASONS } from '../data/seasons';
import type { SeasonData, SeasonTeamData } from '../data/seasons/types';
import { rollSeasonForm } from './aging';
import { chooseNumberOne, settleNumbers } from './numbers';
import { overall } from './ratings';
import { Rng, seedFromString } from './rng';
import {
  SAVE_VERSION,
  type CalendarRound,
  type CarStats,
  type Contract,
  type Driver,
  type GameState,
  type Team,
} from './types';

export function carFromTuple(car: SeasonTeamData['car']): CarStats {
  const [highSpeedDownforce, lowSpeedGrip, traction, dragEfficiency, tyreWear, reliability, pitCrew] = car;
  return { highSpeedDownforce, lowSpeedGrip, traction, dragEfficiency, tyreWear, reliability, pitCrew };
}

export function teamFromData(data: SeasonTeamData): Team {
  return {
    id: data.id,
    name: data.name,
    shortName: data.shortName,
    colour: data.colour,
    engineId: data.engineId,
    budgetM: data.budgetM,
    reputation: data.reputation,
    juniorOf: data.juniorOf,
    staff: { ...data.staff },
    car: carFromTuple(data.car),
    nextYearFocus: 0,
    devBank: 0,
    upgrades: [],
    active: true,
  };
}

export function calendarFromData(data: SeasonData): CalendarRound[] {
  return data.calendar.map(([trackId, name, sprint], i) => ({ round: i + 1, trackId, name, sprint }));
}

/** Yearly salary in thousands of USD, rising steeply with overall rating. */
export function salaryFor(driver: Driver): number {
  const above = Math.max(0, overall(driver) - 60);
  return Math.max(500, Math.round(above * above * 40));
}

export interface NewGameOptions {
  startYear: number;
  seedText: string;
  name: string;
  id: string;
  createdAt: string;
}

export function createNewGame(options: NewGameOptions): GameState {
  const data = SEASONS[options.startYear];
  if (!data) throw new Error(`No real season data for ${options.startYear}`);
  const seed = seedFromString(options.seedText);
  const rng = new Rng(seed);
  const year = data.year;

  const raceSeats = new Map<string, string>();
  const reserveSeats = new Map<string, string>();
  for (const team of data.teams) {
    for (const id of team.drivers) raceSeats.set(id, team.id);
    for (const id of team.reserves) reserveSeats.set(id, team.id);
  }

  const drivers: Record<string, Driver> = {};
  for (const profile of DRIVER_PROFILES) {
    const named = raceSeats.has(profile.id) || reserveSeats.has(profile.id);
    if (!named && !isInPool(profile, year)) continue;
    const driver = buildDriver(profile, year);
    if (raceSeats.has(profile.id)) driver.status = 'racing';
    else if (reserveSeats.has(profile.id)) driver.status = 'reserve';
    else if (profile.debut === null || profile.debut > year) driver.status = 'junior';
    else driver.status = 'free';
    drivers[driver.id] = driver;
  }

  for (const driver of Object.values(drivers)) driver.hidden.seasonForm = rollSeasonForm(rng);

  const contracts: Contract[] = [];
  let contractNo = 1;
  const addContract = (driverId: string, teamId: string, role: Contract['role'], length: number) => {
    const driver = drivers[driverId];
    if (!driver) throw new Error(`Season ${year} names unknown driver ${driverId}`);
    contracts.push({
      id: `c${contractNo++}`,
      driverId,
      teamId,
      role,
      startYear: year,
      endYear: year + length - 1,
      salaryK: role === 'race' ? salaryFor(driver) : 300,
    });
  };
  for (const [driverId, teamId] of raceSeats) addContract(driverId, teamId, 'race', rng.int(1, 3));
  for (const [driverId, teamId] of reserveSeats) addContract(driverId, teamId, 'reserve', 1);

  const teams: GameState['teams'] = {};
  for (const t of data.teams) teams[t.id] = teamFromData(t);

  const state: GameState = {
    version: SAVE_VERSION,
    id: options.id,
    name: options.name,
    createdAt: options.createdAt,
    seed,
    rngState: rng.state,
    startYear: year,
    year,
    nextRound: 0,
    drivers,
    teams,
    engines: Object.fromEntries(data.engines.map((e) => [e.id, { ...e }])),
    contracts,
    calendar: calendarFromData(data),
    results: [],
    history: [],
    news: [],
    nextNewsId: 1,
    weatherOverrides: {},
    weekend: null,
    mode: 'watch',
    manager: null,
    career: null,
    raceCalls: {},
    numberOne: null,
  };
  chooseNumberOne(state);
  settleNumbers(state);
  return state;
}
