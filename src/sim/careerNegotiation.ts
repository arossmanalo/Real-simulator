import { declineCareerOffer } from './careerMode';
import { reputationAppetite, reputationOf } from './careerMedia';
import { teamName } from './news';
import { overall } from './ratings';
import type { CareerOffer, Driver, GameState } from './types';

/** The terms the player asks for in a counter-offer. */
export interface ContractAsk {
  salaryK: number;
  years: number;
  numberOne: boolean;
  releaseClause: boolean;
}

export type NegotiationOutcome = 'agreed' | 'countered' | 'walked';

export interface NegotiationResult {
  outcome: NegotiationOutcome;
  message: string;
}

/** Counter-offers a team will hear before it ends the talks. */
export const MAX_TALKS = 3;
export const MIN_YEARS = 1;
export const MAX_YEARS = 4;
/** A team bending to a driver rated this far above their teammate barely notices the number-one demand. */
const CLEAR_LEADER_EDGE = 3;

/** The race driver who would partner the career driver if they took this offer. */
function prospectiveTeammate(state: GameState, offer: CareerOffer, driverId: string): Driver | undefined {
  const year = offer.replaces === undefined ? state.year + 1 : state.year;
  const mate = state.contracts.find(
    (c) =>
      c.teamId === offer.teamId &&
      c.role === 'race' &&
      c.driverId !== driverId &&
      c.driverId !== offer.replaces &&
      c.startYear <= year &&
      c.endYear >= year,
  );
  return mate ? state.drivers[mate.driverId] : undefined;
}

/**
 * How far past its offer a team will stretch, as a share of it: more for a
 * highly rated driver and for one with rival race offers on the table, less
 * with every round of talks.
 */
export function teamAppetite(state: GameState, offer: CareerOffer, driver: Driver): number {
  const rivals = (state.career?.offers ?? []).filter((o) => o !== offer && o.role === 'race').length;
  const fame = state.career ? reputationAppetite(reputationOf(state, state.career)) : 0;
  const base = 0.1 + rivals * 0.08 + Math.max(0, overall(driver) - 80) * 0.01 + fame;
  return Math.min(0.5, base) * (1 - 0.3 * (offer.talks ?? 0));
}

/** What the asked terms cost the team, as a share of its current offer. */
export function askCost(state: GameState, offer: CareerOffer, ask: ContractAsk, driver: Driver): number {
  let cost = Math.max(0, ask.salaryK / offer.salaryK - 1);
  cost += Math.abs(ask.years - offer.years) * 0.05;
  if (ask.numberOne && !offer.numberOne) {
    const mate = prospectiveTeammate(state, offer, driver.id);
    const edge = mate ? overall(driver) - overall(mate) : CLEAR_LEADER_EDGE;
    cost += edge >= CLEAR_LEADER_EDGE ? 0.08 : 0.25;
  }
  if (ask.releaseClause && !offer.releaseClause) cost += 0.1;
  return cost;
}

function sameTerms(offer: CareerOffer, terms: ContractAsk): boolean {
  return (
    offer.salaryK === terms.salaryK &&
    offer.years === terms.years &&
    (offer.numberOne ?? false) === terms.numberOne &&
    (offer.releaseClause ?? false) === terms.releaseClause
  );
}

/**
 * The team's reply to a counter-offer it cannot accept as it stands: meet
 * halfway on salary, take the asked length, and drop the clauses it cannot
 * afford, the number-one demand first.
 */
function counterTerms(state: GameState, offer: CareerOffer, ask: ContractAsk, driver: Driver, appetite: number): ContractAsk {
  const counter: ContractAsk = { ...ask, salaryK: Math.round((offer.salaryK + ask.salaryK) / 2) };
  if (counter.numberOne && askCost(state, offer, counter, driver) > appetite) counter.numberOne = offer.numberOne ?? false;
  if (counter.releaseClause && askCost(state, offer, counter, driver) > appetite) counter.releaseClause = offer.releaseClause ?? false;
  const otherCosts = askCost(state, offer, { ...counter, salaryK: offer.salaryK }, driver);
  const affordable = Math.round(offer.salaryK * (1 + Math.max(0, appetite - otherCosts)));
  counter.salaryK = Math.max(offer.salaryK, Math.min(counter.salaryK, affordable));
  return counter;
}

/**
 * Puts a counter-offer to a team. Terms within what the team will stretch to
 * are agreed and become the offer, ready to sign. Terms a little beyond it
 * draw a counter of the team's own; terms far beyond it, or too many rounds
 * of talks, end them and the offer is withdrawn.
 */
export function negotiateCareerOffer(state: GameState, index: number, ask: ContractAsk): NegotiationResult {
  const career = state.career;
  const offer = career?.offers[index];
  const driver = career ? state.drivers[career.driverId] : undefined;
  if (!career || !offer || !driver) throw new Error('That offer is no longer on the table');
  if (!Number.isInteger(ask.salaryK) || ask.salaryK <= 0) throw new Error('Ask for a salary above zero, in whole thousands');
  if (!Number.isInteger(ask.years) || ask.years < MIN_YEARS || ask.years > MAX_YEARS) {
    throw new Error(`Ask for a deal of ${MIN_YEARS} to ${MAX_YEARS} seasons`);
  }
  const team = teamName(state, offer.teamId);
  if (sameTerms(offer, ask)) return { outcome: 'agreed', message: `Those are already ${team}'s terms. Sign to complete the deal.` };

  const appetite = teamAppetite(state, offer, driver);
  const cost = askCost(state, offer, ask, driver);
  const talks = (offer.talks ?? 0) + 1;
  if (cost <= appetite) {
    career.offers[index] = { ...offer, ...ask, talks };
    return { outcome: 'agreed', message: `${team} agree to your terms. Sign to complete the deal.` };
  }
  if (talks >= MAX_TALKS || cost > appetite * 2) {
    declineCareerOffer(state, index);
    return { outcome: 'walked', message: `${team} walk away from the talks and withdraw their offer.` };
  }
  const counter = counterTerms(state, offer, ask, driver, appetite);
  const unmoved = sameTerms(offer, counter);
  career.offers[index] = { ...offer, ...counter, talks };
  const message = unmoved
    ? `${team} will not go beyond their current offer.`
    : `${team} come back with terms of their own. The offer now shows them.`;
  return { outcome: 'countered', message };
}

/** Salary earned so far across every deal, in thousands: a season counts once it has started. */
export function careerEarningsK(state: GameState, driverId: string): number {
  const lastPaidYear = state.nextRound > 0 ? state.year : state.year - 1;
  return state.contracts
    .filter((c) => c.driverId === driverId)
    .reduce((total, c) => total + c.salaryK * Math.max(0, Math.min(c.endYear, lastPaidYear) - c.startYear + 1), 0);
}
