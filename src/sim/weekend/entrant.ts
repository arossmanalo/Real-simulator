import { carScore, driverScore, type SessionType } from '../performance';
import type { Rng } from '../rng';
import type { Driver, EngineSupplier, RaceCall, Team, Track, Weather, WeekendForm, WeekendPlan, WeekendPrep } from '../types';
import { prepBonus } from './weekendPlan';

export type { WeekendForm };

/** A driver and the car they race this weekend. */
export interface Entrant {
  driver: Driver;
  team: Team;
  engine: EngineSupplier;
  /** The player's instructions for this car; AI cars race to the default plan. */
  call?: RaceCall;
  /** The driver has number-one status: priority on strategy and new parts. */
  numberOne?: boolean;
  /** The career driver's practice focus and qualifying approach. */
  plan?: WeekendPlan;
  /** Practice work done so far this weekend; set by the session runner. */
  prep?: WeekendPrep;
  /**
   * Set on both cars of the career driver's team when one of them has the
   * team's priority: the team may order the other to let them by.
   */
  teamOrders?: { priority: boolean; obeys: boolean };
}

/** Number-one status, in the driver score that sets lap times. */
export const NUMBER_ONE_BONUS = 0.8;

export const SETUP_SD = 1.3;

export function rollWeekendForm(entrants: Entrant[], rng: Rng): WeekendForm {
  const setup: Record<string, number> = {};
  const driver: Record<string, number> = {};
  for (const { team, driver: d } of entrants) {
    if (setup[team.id] === undefined) {
      // Better operations staff miss the setup window less often.
      const sd = SETUP_SD * (1.2 - team.staff.operations / 250);
      setup[team.id] = rng.normal(0, sd);
    }
    const formSd = 1.2 + (100 - d.stats.consistency) / 15;
    driver[d.id] = d.hidden.seasonForm + rng.normal(0, formSd);
  }
  return { setup, driver };
}

export function entrantCarScore(entrant: Entrant, track: Track, form: WeekendForm): number {
  return carScore(entrant.team.car, entrant.engine, track) + (form.setup[entrant.team.id] ?? 0);
}

export function entrantDriverScore(
  entrant: Entrant,
  session: SessionType,
  weather: Weather,
  form: WeekendForm,
): number {
  const priority = entrant.numberOne ? NUMBER_ONE_BONUS : 0;
  const prep = prepBonus(entrant.prep, session);
  return driverScore(entrant.driver.stats, session, weather) + (form.driver[entrant.driver.id] ?? 0) + priority + prep;
}
