import { describe, expect, it } from 'vitest';
import { SKILL_KEYS } from './aging';
import { acceptCareerOffer, applyTraining, careerSeatGap, careerStartingTeams, considerCareerPromotion, declineCareerOffer, mustAnswerOffers, PROMOTION_COOLDOWN_RACES, summerBreakRound, rookieSpec, setTrainingFocus, TALENT_POTENTIAL } from './careerMode';
import { activeContracts } from './entrants';
import { startNextSeason } from './offseason';
import { overall } from './ratings';
import { Rng } from './rng';
import { playNextWeekend, playRestOfSeason, playUntilDecision } from './season';
import { createNewGame } from './newGame';
import { startGame } from './startGame';
import type { GameState } from './types';

const options = { startYear: 2026, seedText: 'career', name: 'C', id: 'c', createdAt: '' };

function careerGame(
  startTeamId: string | null,
  talent: 'prodigy' | 'strong' | 'solid' = 'strong',
  seedText = options.seedText,
): GameState {
  return startGame({ ...options, seedText }, {
    mode: 'career',
    career: { firstName: 'Test', lastName: 'Driver', nationality: 'PHI', age: 19, talent, startTeamId },
  });
}

describe('career mode', () => {
  it('builds a rookie below their ceiling with room to grow', () => {
    const spec = rookieSpec({ firstName: 'A', lastName: 'B', nationality: 'PHI', age: 18, talent: 'prodigy', startTeamId: null });
    expect(spec.hidden.potential).toBe(TALENT_POTENTIAL.prodigy);
    expect(spec.stats.pace).toBeLessThan(TALENT_POTENTIAL.prodigy - 5);
    expect(spec.stats.pace).toBeGreaterThan(60);
  });

  it('starts the player in a race seat at one of the slowest teams', () => {
    const teamId = careerStartingTeams(createNewGame(options))[0]?.id ?? null;
    if (!teamId) throw new Error('No starting team');
    const state = careerGame(teamId);
    expect(state.mode).toBe('career');
    const id = state.career?.driverId;
    const seat = activeContracts(state, 'race').find((c) => c.driverId === id);
    expect(seat?.teamId).toBe(teamId);
  });

  it('refuses a front-running team for a newcomer', () => {
    expect(() => careerGame('mclaren')).toThrow();
  });

  /** Plays out the season, turns every offer down and runs the winter. */
  function nextSeasonDecliningOffers(prev: GameState): GameState {
    const done = structuredClone(playRestOfSeason(prev));
    while ((done.career?.offers.length ?? 0) > 0) declineCareerOffer(done, 0);
    return startNextSeason(done);
  }

  it('trains the chosen skill harder over the winter', () => {
    const plain = careerGame(null);
    const trained = structuredClone(plain);
    setTrainingFocus(trained, 'wet');
    const id = plain.career?.driverId ?? '';
    const a = nextSeasonDecliningOffers(plain).drivers[id];
    const b = nextSeasonDecliningOffers(trained).drivers[id];
    if (!a || !b) throw new Error('Driver missing');
    expect(b.stats.wet).toBeGreaterThan(a.stats.wet);
  }, 30_000);

  it('never retires or prunes the player driver', () => {
    let state = careerGame(null, 'solid');
    for (let i = 0; i < 4; i++) state = nextSeasonDecliningOffers(state);
    const driver = state.drivers[state.career?.driverId ?? ''];
    expect(driver?.status).not.toBe('retired');
  }, 20_000);

  it('offers seats after the season to a strong driver and signs the one accepted', () => {
    const state = structuredClone(careerGame(null, 'prodigy'));
    const id = state.career?.driverId ?? '';
    const driver = state.drivers[id];
    if (!driver) throw new Error('Driver missing');
    for (const key of SKILL_KEYS) driver.stats[key] = 92;
    const done = structuredClone(playRestOfSeason(state));
    expect(overall(driver)).toBeGreaterThan(85);
    const offers = done.career?.offers ?? [];
    expect(offers.length).toBeGreaterThan(0);
    const index = offers.findIndex((o) => o.role === 'race');
    acceptCareerOffer(done, index >= 0 ? index : 0);
    const next = startNextSeason(done);
    const chosen = offers[index >= 0 ? index : 0];
    const contract = next.contracts.find((c) => c.driverId === id && c.startYear <= 2027 && c.endYear >= 2027);
    expect(contract?.teamId).toBe(chosen?.teamId);
  });

  const seeds = ['a', 'b', 'c', 'd'];

  it('keeps a re-signed deal even after a season beaten by the teammate', () => {
    for (const seed of seeds) {
      const state = structuredClone(careerGame('haas', 'solid', seed));
      const id = state.career?.driverId ?? '';
      const driver = state.drivers[id];
      if (!driver || !state.career) throw new Error('Driver missing');
      for (const key of SKILL_KEYS) driver.stats[key] = 45;
      const done = structuredClone(playRestOfSeason(state));
      if (!done.career) throw new Error('Career missing');
      done.career.offers = [{ teamId: 'haas', role: 'race', years: 2, salaryK: 1000 }];
      acceptCareerOffer(done, 0);
      const next = startNextSeason(done);
      const seat = activeContracts(next, 'race').find((c) => c.driverId === id);
      expect(seat?.teamId, `seed ${seed}`).toBe('haas');
    }
  }, 30_000);

  it('is never bought out of a contract without accepting an offer', () => {
    for (const seed of seeds) {
      const state = structuredClone(careerGame('cadillac', 'prodigy', seed));
      const id = state.career?.driverId ?? '';
      const driver = state.drivers[id];
      if (!driver) throw new Error('Driver missing');
      for (const key of SKILL_KEYS) driver.stats[key] = 96;
      const next = startNextSeason(playRestOfSeason(state));
      const seat = activeContracts(next, 'race').find((c) => c.driverId === id);
      expect(seat?.teamId, `seed ${seed}`).toBe('cadillac');
    }
  }, 30_000);

  it('all-round training lifts the two weakest skills by a point', () => {
    const state = structuredClone(careerGame(null));
    const driver = state.drivers[state.career?.driverId ?? ''];
    if (!driver) throw new Error('Driver missing');
    for (const key of SKILL_KEYS) driver.stats[key] = 70;
    driver.stats.wet = 60;
    driver.stats.starts = 62;
    applyTraining(state);
    expect(driver.stats.wet).toBe(61);
    expect(driver.stats.starts).toBe(63);
    expect(driver.stats.pace).toBe(70);
  });

  it('focused training stops a few points above potential', () => {
    const state = structuredClone(careerGame(null, 'solid'));
    const driver = state.drivers[state.career?.driverId ?? ''];
    if (!driver || !state.career) throw new Error('Driver missing');
    state.career.trainingFocus = 'pace';
    driver.stats.pace = driver.hidden.potential + 3;
    applyTraining(state);
    expect(driver.stats.pace).toBe(driver.hidden.potential + 4);
    applyTraining(state);
    expect(driver.stats.pace).toBe(driver.hidden.potential + 4);
  });

  /** Plays weekends until the career driver holds a mid-season promotion offer, or the season ends. */
  function untilPromotionOffer(state: GameState): GameState {
    let current = state;
    while (current.nextRound < current.calendar.length) {
      current = playNextWeekend(current);
      if (current.career?.offers.some((o) => o.replaces !== undefined)) return current;
    }
    return current;
  }

  function starAtCadillac(seed: string): GameState {
    const state = structuredClone(careerGame('cadillac', 'prodigy', seed));
    const driver = state.drivers[state.career?.driverId ?? ''];
    if (!driver) throw new Error('Driver missing');
    for (const key of SKILL_KEYS) driver.stats[key] = 97;
    return state;
  }

  it('offers a star at a backmarker a better seat during the season', () => {
    const state = untilPromotionOffer(starAtCadillac('promo'));
    const offer = state.career?.offers.find((o) => o.replaces !== undefined);
    expect(offer, 'a mid-season offer').toBeDefined();
    expect(state.nextRound).toBeLessThan(state.calendar.length);
    expect(offer?.teamId).not.toBe('cadillac');
  }, 30_000);

  it('moves the driver at once when they accept, and the dropped driver takes their old seat', () => {
    const state = structuredClone(untilPromotionOffer(starAtCadillac('promo')));
    const id = state.career?.driverId ?? '';
    const index = state.career?.offers.findIndex((o) => o.replaces !== undefined) ?? -1;
    const offer = state.career?.offers[index];
    if (!offer?.replaces) throw new Error('No mid-season offer to accept');
    const replaced = offer.replaces;
    acceptCareerOffer(state, index);
    const seats = activeContracts(state, 'race');
    expect(seats.find((c) => c.driverId === id)?.teamId).toBe(offer.teamId);
    expect(seats.find((c) => c.driverId === replaced)?.teamId).toBe('cadillac');
    const next = playNextWeekend(state);
    const race = next.results[next.results.length - 1]?.race.entries ?? [];
    expect(race.find((e) => e.driverId === id)?.teamId).toBe(offer.teamId);
  }, 30_000);

  it('lets an unanswered mid-season offer lapse after the next race', () => {
    const state = structuredClone(untilPromotionOffer(starAtCadillac('promo')));
    if (!state.career) throw new Error('No career');
    state.career.offers.push({ teamId: 'ferrari', role: 'race', years: 2, salaryK: 5000 });
    // Too late in the season for a new promotion, so only the lapse rule acts.
    state.nextRound = state.calendar.length - 2;
    considerCareerPromotion(state, new Rng(1));
    expect(state.career.offers).toEqual([{ teamId: 'ferrari', role: 'race', years: 2, salaryK: 5000 }]);
  }, 30_000);

  it('stops running the season when a mid-season offer arrives', () => {
    const state = playUntilDecision(starAtCadillac('promo'));
    expect(state.nextRound).toBeLessThan(state.calendar.length);
    expect(state.career?.offers.some((o) => o.replaces !== undefined)).toBe(true);
  }, 30_000);

  it('stops running the season when an offer for next season arrives', () => {
    const start = structuredClone(starAtCadillac('next'));
    if (!start.career) throw new Error('No career');
    // Past the point where mid-season promotions are made, so only next-season talks can stop it.
    start.career.promotionCooldowns = Object.fromEntries(Object.keys(start.teams).map((id) => [id, 99]));
    const state = playUntilDecision(start);
    expect(state.career?.offers.length, 'an offer stopped the run').toBeGreaterThan(0);
    expect(state.career?.offers.every((o) => o.replaces === undefined)).toBe(true);
    expect(state.nextRound).toBeLessThan(state.calendar.length);
  }, 30_000);

  it('never puts a free-agent career driver into a seat without an accepted offer', () => {
    for (const seed of ['a', 'b']) {
      let state = structuredClone(careerGame(null, 'prodigy', seed));
      const id = state.career?.driverId ?? '';
      const driver = state.drivers[id];
      if (!driver) throw new Error('Driver missing');
      for (const key of SKILL_KEYS) driver.stats[key] = 95;
      driver.status = 'free';
      while (state.nextRound < state.calendar.length) {
        state = playNextWeekend(state);
        expect(activeContracts(state, 'race').some((c) => c.driverId === id), `seed ${seed}`).toBe(false);
      }
    }
  }, 30_000);

  it('opens talks for next season at the summer break, not before', () => {
    let state = starAtCadillac('summer');
    const firstOfferRound: number[] = [];
    while (state.nextRound < state.calendar.length) {
      state = playNextWeekend(state);
      const nextSeason = state.career?.offers.some((o) => o.replaces === undefined && o.role === 'race') ?? false;
      if (nextSeason) firstOfferRound.push(state.nextRound);
      // Answer nothing and keep the star at Cadillac, so talks keep running.
      if (state.career) state.career.offers = state.career.offers.filter((o) => o.replaces === undefined);
    }
    expect(firstOfferRound.length).toBeGreaterThan(0);
    expect(summerBreakRound(state)).toBeGreaterThan(state.calendar.length / 2);
    expect(Math.min(...firstOfferRound)).toBeGreaterThanOrEqual(summerBreakRound(state));
    expect(Math.min(...firstOfferRound)).toBeLessThan(state.calendar.length);
  }, 30_000);

  it('signs a next-season offer taken mid-season and keeps racing for the current team until then', () => {
    let state = starAtCadillac('summer');
    let index = -1;
    while (state.nextRound < state.calendar.length && index < 0) {
      state = playNextWeekend(state);
      if (state.career) state.career.offers = state.career.offers.filter((o) => o.replaces === undefined);
      index = state.career?.offers.findIndex((o) => o.role === 'race') ?? -1;
    }
    const draft = structuredClone(state);
    const offer = draft.career?.offers[index];
    if (!offer) throw new Error('No next-season offer arrived');
    expect(draft.nextRound).toBeLessThan(draft.calendar.length);
    acceptCareerOffer(draft, index);
    const id = draft.career?.driverId ?? '';
    expect(activeContracts(draft, 'race').find((c) => c.driverId === id)?.teamId).toBe('cadillac');
    const next = startNextSeason(playRestOfSeason(draft));
    expect(activeContracts(next, 'race').find((c) => c.driverId === id)?.teamId).toBe(offer.teamId);
  }, 30_000);

  it('does not hear again this season from a team whose next-season offer was declined', () => {
    let state = starAtCadillac('summer');
    let declinedTeam: string | null = null;
    while (state.nextRound < state.calendar.length) {
      state = structuredClone(playNextWeekend(state));
      const career = state.career;
      if (!career) throw new Error('No career');
      career.offers = career.offers.filter((o) => o.replaces === undefined);
      if (declinedTeam) {
        expect(career.offers.some((o) => o.teamId === declinedTeam)).toBe(false);
        continue;
      }
      const index = career.offers.findIndex((o) => o.role === 'race');
      const offer = career.offers[index];
      if (!offer) continue;
      declinedTeam = offer.teamId;
      declineCareerOffer(state, index);
    }
    expect(declinedTeam).not.toBeNull();
  }, 30_000);

  it('waits for an answer to pending offers before the winter, and leaves a driver who declines them seatless', () => {
    const state = structuredClone(careerGame('cadillac', 'prodigy', 'seatless'));
    const id = state.career?.driverId ?? '';
    const driver = state.drivers[id];
    if (!driver) throw new Error('Driver missing');
    for (const key of SKILL_KEYS) driver.stats[key] = 92;
    for (const c of state.contracts) if (c.driverId === id) c.endYear = state.year;
    const done = structuredClone(playRestOfSeason(state));
    if (done.career) done.career.offers = done.career.offers.filter((o) => o.replaces === undefined);
    expect(done.career?.offers.length ?? 0).toBeGreaterThan(0);
    expect(mustAnswerOffers(done)).toBe(true);
    expect(() => startNextSeason(done)).toThrow(/Sign one of your offers/);
    while ((done.career?.offers.length ?? 0) > 0) declineCareerOffer(done, 0);
    expect(mustAnswerOffers(done)).toBe(false);
    const next = startNextSeason(done);
    expect(next.contracts.some((c) => c.driverId === id && c.startYear <= next.year && c.endYear >= next.year)).toBe(false);
    expect(next.drivers[id]?.status).toBe('free');
  }, 30_000);

  it('keeps a team that saw its promotion declined from asking again for a few races', () => {
    let state = structuredClone(untilPromotionOffer(starAtCadillac('promo')));
    const index = state.career?.offers.findIndex((o) => o.replaces !== undefined) ?? -1;
    const team = state.career?.offers[index]?.teamId;
    if (!team) throw new Error('No mid-season offer');
    const declinedAt = state.nextRound;
    declineCareerOffer(state, index);
    // The team may ask again straight after the fourth race; until then it stays quiet.
    while (state.nextRound + 1 < declinedAt + PROMOTION_COOLDOWN_RACES && state.nextRound < state.calendar.length) {
      state = playNextWeekend(state);
      expect(state.career?.offers.some((o) => o.replaces !== undefined && o.teamId === team), `round ${state.nextRound}`).toBe(false);
    }
  }, 30_000);

  it('flags a season without a race seat only for a driver who has raced in F1', () => {
    const junior = structuredClone(playRestOfSeason(careerGame(null, 'solid', 'gap')));
    expect(careerSeatGap(junior)).toBeNull();

    const racer = structuredClone(playRestOfSeason(careerGame('cadillac', 'solid', 'gap')));
    const id = racer.career?.driverId ?? '';
    const nextYear = racer.year + 1;
    const raceDeal = racer.contracts.find((c) => c.driverId === id && c.role === 'race');
    if (!raceDeal) throw new Error('No race deal');
    raceDeal.endYear = nextYear;
    expect(careerSeatGap(racer)).toBeNull();
    raceDeal.endYear = racer.year;
    expect(careerSeatGap(racer)).toBe('none');
    racer.contracts.push({ ...raceDeal, id: 'reserve-deal', role: 'reserve', startYear: nextYear, endYear: nextYear });
    expect(careerSeatGap(racer)).toBe('reserve');
  }, 30_000);
});
