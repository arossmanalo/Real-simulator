import { learnFromRace } from './aging';
import { careerTotals, fullCareer } from './career';
import { activeContracts } from './entrants';
import { randomName } from './names';
import { addNews, driverName } from './news';
import { ageInSeason, overall } from './ratings';
import type { Rng } from './rng';
import type { CareerState, Driver, FeederEntrant, FeederRecord, FeederSeason, FeederSeries, GameState } from './types';

export const SERIES_NAMES: Record<FeederSeries, string> = { f3: 'F3', f2: 'F2' };
const FIELD_SIZE: Record<FeederSeries, number> = { f3: 30, f2: 22 };
/** Rating of the series regulars who fill the field around the drivers in the save. */
const REGULAR_RATING: Record<FeederSeries, { mean: number; sd: number }> = {
  f3: { mean: 64, sd: 4 },
  f2: { mean: 70, sd: 4 },
};
/** Ages a driver can race in each series. */
const AGE_RANGE: Record<FeederSeries, [number, number]> = { f3: [16, 21], f2: [18, 25] };
/** A junior rated this high goes straight to F2. */
const F2_ENTRY_RATING = 74;
/** An F3 finish this high earns a step up to F2. */
const F3_PROMOTION_POSITION = 5;
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const RETIREMENT_CHANCE = 0.07;

/** Superlicence points for a championship position, by series. */
const SUPERLICENCE: Record<FeederSeries, number[]> = {
  f2: [40, 40, 40, 30, 30, 20, 10, 8, 6, 4],
  f3: [30, 25, 20, 15, 12, 9, 7, 5, 3, 2],
};
/** Superlicence points needed for an F1 race seat. */
export const SUPERLICENCE_REQUIRED = 40;
/** Seasons the superlicence counts. */
const SUPERLICENCE_YEARS = 3;

/** The feeder series run alongside about two F1 weekends in three. */
export function isFeederRound(roundIndex: number): boolean {
  return roundIndex % 5 < 3;
}

export function feederRoundCount(f1Rounds: number): number {
  let count = 0;
  for (let i = 0; i < f1Rounds; i++) if (isFeederRound(i)) count++;
  return count;
}

/** Championship order: points, then name for a stable tie-break. */
export function feederStandings(season: FeederSeason): FeederEntrant[] {
  return [...season.entrants].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}

function positionOf(season: FeederSeason, id: string): number {
  return feederStandings(season).findIndex((e) => e.id === id) + 1;
}

function hasRacedInF1(state: GameState, driver: Driver): boolean {
  return (
    careerTotals(fullCareer(state, driver)).starts > 0 ||
    state.results.some((w) => w.race.entries.some((e) => e.driverId === driver.id))
  );
}

/**
 * Superlicence points the career driver holds from feeder finishes over
 * the last three seasons. Counting the season under way, at its current
 * standing, shows where the driver is heading.
 */
export function superlicencePoints(state: GameState, career: CareerState, includeCurrent: boolean): number {
  const records: FeederRecord[] = [...(career.feederHistory ?? [])];
  const live = career.feeder;
  if (includeCurrent && live && live.year === state.year) {
    records.push({ series: live.series, year: live.year, position: positionOf(live, career.driverId), points: 0 });
  }
  return records
    .filter((r) => r.year > state.year - SUPERLICENCE_YEARS)
    .reduce((total, r) => total + (SUPERLICENCE[r.series][r.position - 1] ?? 0), 0);
}

/**
 * May the career driver take an F1 race seat: an F1 starter, or one with
 * enough superlicence points. A seat for next season may count the feeder
 * season under way; a seat straight away only counts finished seasons.
 */
export function canRaceInF1(state: GameState, forNextSeason: boolean): boolean {
  const career = state.career;
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (!career || !driver) return false;
  return hasRacedInF1(state, driver) || superlicencePoints(state, career, forNextSeason) >= SUPERLICENCE_REQUIRED;
}

/** How much a team values a strong feeder season, on the driver-value scale. */
export function feederReputation(state: GameState, career: CareerState): number {
  const live = career.feeder && career.feeder.year === state.year ? career.feeder : null;
  const latest = live
    ? { series: live.series, position: positionOf(live, career.driverId) }
    : (career.feederHistory ?? []).filter((r) => r.year === state.year - 1).at(-1);
  if (!latest || latest.series !== 'f2') return 0;
  if (latest.position === 1) return 5;
  if (latest.position <= 3) return 3;
  return latest.position <= 5 ? 1 : 0;
}

function seriesFor(career: CareerState, driver: Driver, year: number): FeederSeries | null {
  const age = ageInSeason(driver, year);
  const history = career.feederHistory ?? [];
  const stepUp =
    overall(driver) >= F2_ENTRY_RATING ||
    history.some((r) => r.series === 'f2') ||
    history.some((r) => r.series === 'f3' && r.position <= F3_PROMOTION_POSITION);
  if (stepUp && age >= AGE_RANGE.f2[0] && age <= AGE_RANGE.f2[1]) return 'f2';
  if (age >= AGE_RANGE.f3[0] && age <= AGE_RANGE.f3[1]) return 'f3';
  return age >= AGE_RANGE.f2[0] && age <= AGE_RANGE.f2[1] ? 'f2' : null;
}

/** The field: the career driver, juniors from the save, and series regulars to fill the grid. */
function buildField(state: GameState, series: FeederSeries, driver: Driver, rng: Rng): FeederEntrant[] {
  const seated = new Set(activeContracts(state, 'race').map((c) => c.driverId));
  const [minAge, maxAge] = AGE_RANGE[series];
  const field: FeederEntrant[] = [{ id: driver.id, name: driverName(state, driver.id), driverId: driver.id, rating: overall(driver), points: 0 }];
  const juniors = Object.values(state.drivers)
    .filter((d) => d.id !== driver.id && d.status !== 'retired' && !seated.has(d.id))
    .filter((d) => ageInSeason(d, state.year) >= minAge && ageInSeason(d, state.year) <= maxAge)
    .sort((a, b) => overall(b) - overall(a));
  const fromSave = series === 'f2' ? juniors : juniors.filter((d) => overall(d) < F2_ENTRY_RATING);
  for (const d of fromSave.slice(0, FIELD_SIZE[series] - 1)) {
    field.push({ id: d.id, name: driverName(state, d.id), driverId: d.id, rating: overall(d), points: 0 });
  }
  const { mean, sd } = REGULAR_RATING[series];
  while (field.length < FIELD_SIZE[series]) {
    const name = randomName(rng);
    field.push({ id: `${series}-${state.year}-${field.length}`, name: `${name.firstName} ${name.lastName}`, rating: Math.round(rng.normal(mean, sd)), points: 0 });
  }
  return field;
}

/**
 * At the start of a season, a career driver who has never raced in F1 and
 * has no race seat joins a feeder series: F3 to start, F2 for a junior
 * rated highly enough or who earned the step up.
 */
export function enterFeederSeries(state: GameState, rng: Rng): void {
  const career = state.career;
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (!career || !driver || driver.status === 'retired') return;
  career.feeder = null;
  if (activeContracts(state, 'race').some((c) => c.driverId === driver.id) || hasRacedInF1(state, driver)) return;
  const series = seriesFor(career, driver, state.year);
  if (!series) return;
  career.feeder = { series, year: state.year, entrants: buildField(state, series, driver, rng), results: [] };
  addNews(state, 'rookie', `${driverName(state, driver.id)} races in ${SERIES_NAMES[series]} in ${state.year}.`, [driver.id]);
}

/**
 * Runs a feeder round alongside an F1 weekend, while the career driver is
 * still racing in it: a quick race decided by rating and the day's form,
 * scored on the feature-race points.
 */
export function runFeederRound(state: GameState, roundIndex: number, rng: Rng): void {
  const career = state.career;
  const season = career?.feeder;
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (!career || !season || !driver || season.year !== state.year || !isFeederRound(roundIndex)) return;
  if (activeContracts(state, 'race').some((c) => c.driverId === driver.id)) return;

  const performances = season.entrants.map((entrant) => {
    const linked = entrant.driverId ? state.drivers[entrant.driverId] : undefined;
    const rating = linked ? overall(linked) : entrant.rating;
    const spread = linked ? 1.5 + (100 - linked.stats.consistency) / 15 : 3;
    const retired = rng.chance(RETIREMENT_CHANCE);
    return { entrant, linked, retired, score: rating + rng.normal(0, spread) };
  });
  const finishers = performances.filter((p) => !p.retired).sort((a, b) => b.score - a.score);
  finishers.forEach((p, i) => {
    p.entrant.points += POINTS[i] ?? 0;
  });
  const own = finishers.findIndex((p) => p.entrant.id === driver.id);
  season.results.push(own >= 0 ? own + 1 : 0);
  for (const p of performances) if (p.linked) learnFromRace(p.linked, state.year, rng);

  if (own === 0) addNews(state, 'race', `${driverName(state, driver.id)} wins in ${SERIES_NAMES[season.series]}.`, [driver.id]);
}

/** Files the season's final standing in the career record, once the season is over. */
export function closeFeederSeason(state: GameState): void {
  const career = state.career;
  const season = career?.feeder;
  if (!career || !season || season.year !== state.year || season.results.length === 0) return;
  const position = positionOf(season, career.driverId);
  const points = season.entrants.find((e) => e.id === career.driverId)?.points ?? 0;
  career.feederHistory = [...(career.feederHistory ?? []), { series: season.series, year: season.year, position, points }];
  const name = SERIES_NAMES[season.series];
  const text = position === 1 ? `${driverName(state, career.driverId)} is the ${season.year} ${name} champion.` : `${driverName(state, career.driverId)} finishes ${season.year} ${name} in position ${position}.`;
  addNews(state, 'rookie', text, [career.driverId]);
}
