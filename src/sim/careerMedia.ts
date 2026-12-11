import { careerTotals, fullCareer } from './career';
import { STARTING_TEAM_CONFIDENCE } from './careerObjectives';
import { currentTeammateId, teammateBond } from './careerTeam';
import { addNews, driverName, teamName } from './news';
import { careerDriverId } from './player';
import { teamOrderOutcome } from './teamOrders';
import type { CareerState, GameState, PressQuestion, PressTopic, WeekendResult } from './types';

/**
 * Where a newcomer starts, and where the paddock's view of a driver settles
 * without results to move it. Reputation changes offers only away from here.
 */
export const NEUTRAL_REPUTATION = 30;
/** Share of the gap to neutral that reputation closes each winter. */
const WINTER_FADE = 0.2;
/** Reputation from one race. Ignoring team orders is drama, and the press loves drama. */
const RACE_REPUTATION = { win: 4, podium: 2, pole: 1, points: 0.5, crash: -2, ordersIgnored: 1 } as const;
/** A question that nothing newer has replaced lapses after this many races. */
const PRESS_LIFETIME = 2;

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

/**
 * The career driver's reputation. A save from before reputation was kept
 * starts from the driver's record so far.
 */
export function reputationOf(state: GameState, career: CareerState): number {
  if (career.reputation !== undefined) return career.reputation;
  const driver = state.drivers[career.driverId];
  if (!driver) return NEUTRAL_REPUTATION;
  const t = careerTotals(fullCareer(state, driver));
  return clamp(NEUTRAL_REPUTATION + t.wins * 3 + t.podiums + t.titles * 10 + Math.min(t.starts, 100) * 0.1);
}

/** Multiplier on the salary teams offer: a famous driver costs more. */
export function reputationPay(reputation: number): number {
  return 1 + (reputation - NEUTRAL_REPUTATION) / 250;
}

/** Driver-value points a team adds for reputation when picking whom to sign. */
export function reputationValue(reputation: number): number {
  return (reputation - NEUTRAL_REPUTATION) / 12;
}

/** Extra room a team leaves in talks for a driver the paddock rates. */
export function reputationAppetite(reputation: number): number {
  return Math.max(0, reputation - NEUTRAL_REPUTATION) / 600;
}

/** Plain words for a reputation score. */
export function reputationLabel(reputation: number): string {
  if (reputation >= 80) return 'Star';
  if (reputation >= 60) return 'Respected';
  if (reputation >= 35) return 'Known';
  return 'Unknown';
}

interface PressAnswer {
  text: string;
  confidence?: number;
  reputation?: number;
  bond?: number;
}

interface PressScript {
  question: (team: string, mate: string) => string;
  answers: PressAnswer[];
}

export const PRESS: Record<PressTopic, PressScript> = {
  win: {
    question: (team) => `A win for ${team}. What made the difference today?`,
    answers: [
      { text: 'The team gave me a great car.', confidence: 3, reputation: -1 },
      { text: 'I made the difference out there.', reputation: 3, confidence: -2 },
      { text: "It's one race. We keep our heads down." },
    ],
  },
  podium: {
    question: (team) => `A podium for ${team}. Can you fight for wins?`,
    answers: [
      { text: 'Yes, and soon.', reputation: 2, confidence: -1 },
      { text: 'We need more from the car first.', reputation: 3, confidence: -3 },
      { text: "Every point counts. I'm happy with this.", confidence: 2, reputation: -1 },
    ],
  },
  crash: {
    question: () => 'You went out with a crash. What happened?',
    answers: [
      { text: "My mistake. I'll learn from it.", confidence: 2, reputation: -1 },
      { text: 'Somebody else caused it.', reputation: 1, confidence: -1 },
      { text: 'No comment.' },
    ],
  },
  orders: {
    question: (_team, mate) => `You ignored the team's order to let ${mate} by. Why?`,
    answers: [
      { text: "I'm here to race, not to finish second.", reputation: 3, confidence: -3, bond: -5 },
      { text: "I'll talk to the team in private." },
      { text: "I regret it. It won't happen again.", confidence: 3, reputation: -2, bond: 5 },
    ],
  },
  beaten: {
    question: (_team, mate) => `${mate} has finished ahead of you three races running. Is something wrong?`,
    answers: [
      { text: "They're doing a great job. I'll get there.", bond: 5, reputation: -1 },
      { text: 'I want the setup they have.', confidence: -2, bond: -5, reputation: 2 },
      { text: 'The results will turn.' },
    ],
  },
  slump: {
    question: (team) => `No points in four races. Is ${team} going backwards?`,
    answers: [
      { text: "The car isn't good enough right now.", confidence: -4, reputation: 2 },
      { text: "It's on me. I need to do better.", confidence: 2, reputation: -1 },
      { text: 'We know what to fix.' },
    ],
  },
};

/** Races in a row behind the teammate, and without points, that make a story. */
const BEATEN_STREAK = 3;
const SLUMP_STREAK = 4;

/** True when the latest `length` weekends all match and the one before them did not. */
function streakJustReached(results: WeekendResult[], length: number, matches: (w: WeekendResult) => boolean): boolean {
  const run = results.slice(-length);
  if (run.length < length || !run.every(matches)) return false;
  const before = results.at(-length - 1);
  return !before || !matches(before);
}

/** The race's biggest story for the career driver, if the press would ask about one. */
function pressTopic(state: GameState, result: WeekendResult, id: string): PressTopic | null {
  const own = result.race.entries.find((e) => e.driverId === id);
  if (!own) return null;
  if (teamOrderOutcome(result.race, id) === 'ignored') return 'orders';
  if (own.position === 1 && own.status === 'finished') return 'win';
  if (own.retirementReason === 'Accident' || own.retirementReason === 'Collision') return 'crash';
  if (own.position <= 3 && own.status === 'finished') return 'podium';
  // A streak is asked about once, in the race that completes it, not again while it lasts.
  const behindMate = (w: WeekendResult) => {
    const me = w.race.entries.find((e) => e.driverId === id);
    const mate = me && w.race.entries.find((e) => e.teamId === me.teamId && e.driverId !== id);
    return Boolean(me && mate && mate.position < me.position);
  };
  if (streakJustReached(state.results, BEATEN_STREAK, behindMate)) return 'beaten';
  const expectsPoints = (state.career?.targets?.expectedPosition ?? 99) <= 7;
  const pointless = (w: WeekendResult) => {
    const me = w.race.entries.find((e) => e.driverId === id);
    return Boolean(me && me.points === 0);
  };
  if (expectsPoints && streakJustReached(state.results, SLUMP_STREAK, pointless)) return 'slump';
  return null;
}

function raceReputation(result: WeekendResult, id: string): number {
  const own = result.race.entries.find((e) => e.driverId === id);
  if (!own) return 0;
  let change = 0;
  if (own.position === 1 && own.status === 'finished') change += RACE_REPUTATION.win;
  else if (own.position <= 3 && own.status === 'finished') change += RACE_REPUTATION.podium;
  else if (own.points > 0) change += RACE_REPUTATION.points;
  if (result.qualifying.entries[0]?.driverId === id) change += RACE_REPUTATION.pole;
  if (own.retirementReason === 'Accident') change += RACE_REPUTATION.crash;
  if (teamOrderOutcome(result.race, id) === 'ignored') change += RACE_REPUTATION.ordersIgnored;
  return change;
}

/**
 * After each race: results move the driver's reputation, and the press may
 * want an answer about the race's biggest story. A newer question replaces
 * an unanswered one, which otherwise lapses after a couple of races.
 */
export function updateCareerMedia(state: GameState, result: WeekendResult): void {
  const career = state.career;
  const id = careerDriverId(state);
  if (!career || !id) return;
  career.reputation = clamp(reputationOf(state, career) + raceReputation(result, id));
  const topic = pressTopic(state, result, id);
  if (topic) career.press = { year: state.year, round: result.round, topic };
  else if (career.press && (career.press.year !== state.year || result.round - career.press.round >= PRESS_LIFETIME)) {
    career.press = null;
  }
}

/** Each winter reputation drifts part of the way back to neutral, and old questions are dropped. */
export function fadeReputation(state: GameState): void {
  const career = state.career;
  if (!career) return;
  const now = reputationOf(state, career);
  career.reputation = clamp(now + (NEUTRAL_REPUTATION - now) * WINTER_FADE);
  career.press = null;
}

/** The question's text, with the team and teammate named. */
export function pressQuestionText(state: GameState, press: PressQuestion): string {
  const id = careerDriverId(state);
  const result = state.results.find((w) => w.round === press.round);
  const own = result?.race.entries.find((e) => e.driverId === id);
  const mate = own && result?.race.entries.find((e) => e.teamId === own.teamId && e.driverId !== id);
  const team = own ? teamName(state, own.teamId) : 'the team';
  return PRESS[press.topic].question(team, mate ? driverName(state, mate.driverId) : 'your teammate');
}

/** Gives the chosen answer: it moves team confidence, reputation and the teammate bond. */
export function answerPress(state: GameState, index: number): void {
  const career = state.career;
  const id = careerDriverId(state);
  const press = career?.press;
  if (!career || !id || !press) throw new Error('There is no press question waiting');
  const answer = PRESS[press.topic].answers[index];
  if (!answer) throw new Error('That answer is not one of the choices');
  career.confidence = clamp((career.confidence ?? STARTING_TEAM_CONFIDENCE) + (answer.confidence ?? 0));
  career.reputation = clamp(reputationOf(state, career) + (answer.reputation ?? 0));
  const mate = currentTeammateId(state);
  if (mate && answer.bond) career.teammate = { driverId: mate, score: clamp(teammateBond(state) + answer.bond) };
  career.press = null;
  addNews(state, 'race', `${driverName(state, id)} to the press: "${answer.text}"`, [id]);
}
