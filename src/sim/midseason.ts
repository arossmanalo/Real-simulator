import { activeContracts } from './entrants';
import { endContract, signContract } from './market';
import { addNews, driverName, teamName } from './news';
import { careerDriverId, managedTeamId } from './player';
import type { Rng } from './rng';
import type { Driver, GameState, Team } from './types';
import { driverValue, reviewSeason } from './valuation';

/** Teams give a struggling driver at least this many races before acting. */
const MIN_RACES_BEFORE_DROP = 5;
/** Chance per weekend that a team acts once a driver qualifies for the axe. */
const DROP_CHANCE = 0.12;

function droppedThisSeason(state: GameState, teamId: string): boolean {
  return state.news.some((n) => n.kind === 'drop' && n.year === state.year && n.teamIds[0] === teamId);
}

function juniorTeamOf(state: GameState, team: Team): Team | undefined {
  return Object.values(state.teams).find((t) => t.active && t.juniorOf === team.id);
}

/**
 * After a weekend, a team may replace a driver who is being thrashed by their
 * teammate when a clearly better option is available: their reserve, a free
 * agent, or a driver from their junior team (who then swaps seats).
 */
export function considerMidSeasonDrops(state: GameState, rng: Rng): void {
  const roundsLeft = state.calendar.length - state.nextRound;
  if (state.nextRound < MIN_RACES_BEFORE_DROP || roundsLeft < 3) return;

  const reviews = reviewSeason(state.results, state.drivers);
  const year = state.year;
  const raceContracts = activeContracts(state, 'race');

  const playerTeam = managedTeamId(state);
  // The career driver only moves when they accept an offer.
  const careerDriver = careerDriverId(state);
  for (const team of Object.values(state.teams)) {
    if (!team.active || team.id === playerTeam || droppedThisSeason(state, team.id)) continue;
    for (const contract of raceContracts.filter((c) => c.teamId === team.id)) {
      const review = reviews.get(contract.driverId);
      const driver = state.drivers[contract.driverId];
      if (!review || !driver || review.races < MIN_RACES_BEFORE_DROP) continue;
      const struggling = review.headToHead <= 0.25 && review.teammatePoints >= 15 && review.points <= review.teammatePoints * 0.3;
      if (!struggling || !rng.chance(DROP_CHANCE)) continue;

      // Mid-season patience runs on raw results, whoever the teammate is.
      const ownValue = driverValue(driver, year, { ...review, expectedHeadToHead: 0.5 });
      const juniorTeam = juniorTeamOf(state, team);
      const seatedIds = new Set(activeContracts(state, 'race').map((c) => c.driverId));
      const reserveIds = new Set(activeContracts(state, 'reserve').filter((c) => c.teamId === team.id).map((c) => c.driverId));
      const juniorTeamIds = new Set(
        juniorTeam ? activeContracts(state, 'race').filter((c) => c.teamId === juniorTeam.id).map((c) => c.driverId) : [],
      );
      const options: Driver[] = Object.values(state.drivers).filter(
        (d) =>
          d.status !== 'retired' &&
          d.status !== 'junior' &&
          d.id !== careerDriver &&
          (reserveIds.has(d.id) || juniorTeamIds.has(d.id) || (!seatedIds.has(d.id) && d.status === 'free')),
      );
      const replacement = options
        .map((d) => ({ d, value: driverValue(d, year, reviews.get(d.id)) }))
        .sort((a, b) => b.value - a.value)[0];
      if (!replacement || replacement.value < ownValue + 2) continue;

      swapDriver(state, team, driver, replacement.d, juniorTeam);
      addNews(
        state,
        'drop',
        `${teamName(state, team.id)} drop ${driverName(state, driver.id)} after ${review.races} races (beaten ${review.headToHeadText} by teammate, ${review.points}–${review.teammatePoints} on points). ${driverName(state, replacement.d.id)} takes the seat.`,
        [driver.id, replacement.d.id],
        [team.id],
      );
      break;
    }
  }
}

function swapDriver(state: GameState, team: Team, out: Driver, incoming: Driver, juniorTeam: Team | undefined): void {
  const year = state.year;
  const contracts = activeContracts(state);
  const outContract = contracts.find((c) => c.driverId === out.id && c.role === 'race');
  const incomingContracts = contracts.filter((c) => c.driverId === incoming.id);
  const cameFromJuniorTeam = juniorTeam !== undefined && incomingContracts.some((c) => c.teamId === juniorTeam.id && c.role === 'race');

  if (outContract) endContract(outContract, year);
  for (const c of incomingContracts) endContract(c, year);
  signContract(state, incoming, team.id, 'race', year, year);
  incoming.status = 'racing';

  if (cameFromJuniorTeam && juniorTeam) {
    signContract(state, out, juniorTeam.id, 'race', year, year);
    addNews(state, 'transfer', `${driverName(state, out.id)} moves down to ${teamName(state, juniorTeam.id)} for the rest of the season.`, [out.id], [juniorTeam.id]);
  } else {
    out.status = 'free';
  }
}
