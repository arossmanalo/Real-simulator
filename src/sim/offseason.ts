import { SEASONS, seasonDataFor } from '../data/seasons';
import { ageAllDrivers } from './aging';
import { beginRetirementPlan, retireCareerDriver } from './careerLegacy';
import { fadeReputation } from './careerMedia';
import { applyTraining, mustAnswerOffers } from './careerMode';
import { setCareerTargets } from './careerObjectives';
import { closeFeederSeason, enterFeederSeries } from './feeder';
import { evolveTeamsForNewSeason } from './development';
import { endContract, refreshStatuses, retireDrivers, runDriverMarket, signReserves } from './market';
import { makeJobOffers, reviewManagerSeason, setBoardTarget } from './manager';
import { calendarFromData, teamFromData } from './newGame';
import { addNews } from './news';
import { Rng } from './rng';
import { announceChampions, isSeasonComplete, recordCareers, summariseSeason } from './season';
import { addNewTalent, pruneJuniors } from './talent';
import type { GameState } from './types';
import { chooseNumberOne, settleNumbers } from './numbers';

/**
 * Up to 2026, teams enter, leave, rename and change engine supplier as they
 * did in real life. Car performance and line-ups stay fully simulated.
 */
export function applyRealTeamChanges(state: GameState, nextYear: number): void {
  const data = SEASONS[nextYear];
  if (!data) return;
  const listed = new Set(data.teams.map((t) => t.id));

  for (const team of Object.values(state.teams)) {
    if (!team.active || listed.has(team.id)) continue;
    team.active = false;
    for (const c of state.contracts) if (c.teamId === team.id) endContract(c, nextYear);
    addNews(state, 'team', `${team.name} will not be on the ${nextYear} grid.`, [], [team.id]);
  }

  for (const entry of data.teams) {
    if (!state.engines[entry.engineId]) {
      const engine = data.engines.find((e) => e.id === entry.engineId);
      if (!engine) throw new Error(`Season ${nextYear} references unknown engine ${entry.engineId}`);
      state.engines[engine.id] = { ...engine };
      addNews(state, 'team', `${engine.name} enter F1 as an engine supplier for ${nextYear}.`);
    }
    const existing = state.teams[entry.id];
    if (!existing || !existing.active) {
      state.teams[entry.id] = teamFromData(entry);
      addNews(state, 'team', `${entry.name} join the grid for ${nextYear}.`, [], [entry.id]);
      continue;
    }
    if (existing.name !== entry.name) {
      addNews(state, 'team', `${existing.shortName} will race as ${entry.shortName === existing.shortName ? entry.name : entry.shortName} in ${nextYear}.`, [], [entry.id]);
    }
    if (existing.engineId !== entry.engineId) {
      const engineName = state.engines[entry.engineId]?.name ?? entry.engineId;
      addNews(state, 'team', `${entry.shortName} switch to ${engineName} power for ${nextYear}.`, [], [entry.id]);
    }
    existing.name = entry.name;
    existing.shortName = entry.shortName;
    existing.colour = entry.colour;
    existing.engineId = entry.engineId;
    existing.juniorOf = entry.juniorOf;
  }
}

/** Archives the finished season, runs the winter, and sets up the next season. */
export function startNextSeason(prev: GameState): GameState {
  if (!isSeasonComplete(prev)) throw new Error('Finish the current season before starting the next one');
  if (mustAnswerOffers(prev)) throw new Error('Sign one of your offers or decline them before starting the next season');
  const state = structuredClone(prev);
  const rng = new Rng(state.rngState);
  const nextYear = state.year + 1;
  // Winter news is stamped one past the final round, so it sorts after the last race.
  state.nextRound = state.calendar.length + 1;

  closeFeederSeason(state);
  const summary = summariseSeason(state);
  state.history.push(summary);
  recordCareers(state, summary);
  announceChampions(state, summary);
  reviewManagerSeason(state);
  retireCareerDriver(state, nextYear);

  applyRealTeamChanges(state, nextYear);
  if (state.manager?.teamId && !state.teams[state.manager.teamId]?.active) {
    addNews(state, 'team', `${state.manager.name} is out of a job: the team has left the grid.`);
    state.manager.teamId = null;
  }
  retireDrivers(state, nextYear, rng);
  runDriverMarket(state, nextYear, rng);
  beginRetirementPlan(state, nextYear);
  makeJobOffers(state, rng);
  signReserves(state, nextYear);
  evolveTeamsForNewSeason(state, nextYear, rng);
  ageAllDrivers(state, nextYear, rng);
  applyTraining(state);
  fadeReputation(state);
  if (state.career) {
    state.career.offers = [];
    state.career.declined = [];
    state.career.promotionCooldowns = {};
  }
  pruneJuniors(state, nextYear);
  addNewTalent(state, nextYear, rng);
  refreshStatuses(state, nextYear);

  state.year = nextYear;
  state.calendar = calendarFromData(seasonDataFor(nextYear));
  state.results = [];
  state.nextRound = 0;
  state.weatherOverrides = {};
  setBoardTarget(state);
  setCareerTargets(state);
  enterFeederSeries(state, rng);
  chooseNumberOne(state);
  settleNumbers(state);
  state.rngState = rng.state;
  return state;
}
