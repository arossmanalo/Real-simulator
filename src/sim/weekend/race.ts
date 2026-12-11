import { idealLapTime } from '../performance';
import type { Rng } from '../rng';
import type {
  LapSnapshot,
  PacePlan,
  RaceCall,
  RaceEntry,
  RaceEvent,
  RaceRecord,
  Track,
  TrackStatus,
  Weather,
} from '../types';
import { entrantCarScore, entrantDriverScore, type Entrant, type WeekendForm } from './entrant';
import {
  chooseStrategy,
  COMPOUNDS,
  tyreTimeLoss,
  wearFactor,
  type Compound,
  type DryCompound,
  type Strategy,
} from './tyres';
import { prepWearFactor } from './weekendPlan';

export interface RaceInput {
  kind: RaceRecord['kind'];
  laps: number;
  /** Entrants in grid order (pole first). */
  grid: Entrant[];
  track: Track;
  /** Weather on each lap, index 0 = lap 1. */
  weatherByLap: Weather[];
  form: WeekendForm;
  /** Whether the car behind gets a DRS-style boost within a second. */
  overtakeAid: boolean;
  rng: Rng;
}

interface Car {
  entrant: Entrant;
  id: string;
  carScore: number;
  driverDry: number;
  driverWet: number;
  grid: number;
  total: number;
  running: boolean;
  retiredLap: number | null;
  retirementReason: string | null;
  compound: Compound;
  tyreAge: number;
  usedDry: Set<DryCompound>;
  strategy: Strategy;
  stint: number;
  stops: number;
  stoppedThisSafetyCar: boolean;
  bestLap: number | null;
  wear: number;
  /** One-off time loss to apply on the next lap (damage, spins). */
  pendingLoss: number;
}

/** What each pace instruction trades: driver-score points against tyre wear and risk. */
export const PACE_EFFECTS: Record<PacePlan, { score: number; wear: number; crash: number; mechanical: number }> = {
  push: { score: 3, wear: 1.15, crash: 1.4, mechanical: 1.2 },
  balanced: { score: 0, wear: 1, crash: 1, mechanical: 1 },
  conserve: { score: -3, wear: 0.85, crash: 0.7, mechanical: 0.8 },
};

function plannedStops(call: RaceCall | undefined): number | null {
  if (!call || call.stops === 'auto') return null;
  return call.stops === 'one' ? 1 : 2;
}

const START_SPACING = 0.22;
/** Team orders come from half distance, when the car with priority is this close behind its teammate. */
const ORDER_GAP = 1;
/** Time the car letting its teammate by loses doing it. */
const ORDER_LOSS = 0.4;
const SAFETY_CAR_LAP_FACTOR = 1.45;
const VSC_LAP_FACTOR = 1.35;
const FUEL_EFFECT_PER_LAP = 0.0004;

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function name(car: Car): string {
  return car.entrant.driver.lastName;
}

function paceOf(car: Car) {
  return PACE_EFFECTS[car.entrant.call?.pace ?? 'balanced'];
}

function mechanicalChancePerRace(car: Car): number {
  const reliability = 0.5 * car.entrant.team.car.reliability + 0.5 * car.entrant.engine.reliability;
  return (0.015 + (100 - reliability) * 0.0055) * paceOf(car).mechanical;
}

function crashChancePerRace(car: Car, track: Track): number {
  const { consistency } = car.entrant.driver.stats;
  const { aggression } = car.entrant.driver.hidden;
  const base = 0.004 + (100 - consistency) * 0.0011 + aggression * 0.00012;
  return base * (0.6 + track.safetyCarRate) * paceOf(car).crash;
}

export function simulateRace(input: RaceInput): RaceRecord {
  const { laps, track, rng, form, kind } = input;
  const events: RaceEvent[] = [];
  const lapChart: LapSnapshot[] = [];
  const log = (lap: number, kindOf: RaceEvent['kind'], text: string, ids: string[]) =>
    events.push({ lap, kind: kindOf, text, driverIds: ids });

  const startsWet = input.weatherByLap[0] === 'wet';
  const isSprint = kind === 'sprint';

  const cars: Car[] = input.grid.map((entrant, i) => {
    const pace = PACE_EFFECTS[entrant.call?.pace ?? 'balanced'];
    const wear =
      wearFactor(track, entrant.team.car.tyreWear, entrant.driver.stats.tyreManagement) * pace.wear * prepWearFactor(entrant.prep);
    const strategy: Strategy = isSprint
      ? { stints: [wear > 1.2 ? 'medium' : 'soft'], stopLaps: [] }
      : chooseStrategy(track, laps, wear, track.pitLoss, rng, plannedStops(entrant.call));
    const firstDry = strategy.stints[0] ?? 'medium';
    return {
      entrant,
      id: entrant.driver.id,
      carScore: entrantCarScore(entrant, track, form),
      driverDry: entrantDriverScore(entrant, 'race', 'dry', form) + pace.score,
      driverWet: entrantDriverScore(entrant, 'race', 'wet', form) + pace.score,
      grid: i + 1,
      total: 0,
      running: true,
      retiredLap: null,
      retirementReason: null,
      compound: startsWet ? 'inter' : firstDry,
      tyreAge: 0,
      usedDry: new Set(startsWet ? [] : [firstDry]),
      strategy,
      stint: 0,
      stops: 0,
      stoppedThisSafetyCar: false,
      bestLap: null,
      wear,
      pendingLoss: 0,
    };
  });

  let order = [...cars];
  let ordersGiven = false;
  /** A car that let its teammate by on orders, and that teammate: it holds station behind for the rest of the race. */
  const holdingBehind = new Map<string, string>();
  const control: { status: TrackStatus; neutralLapsLeft: number } = { status: 'green', neutralLapsLeft: 0 };
  let anyWet = startsWet;
  let lastDryLap = startsWet ? 0 : 1;
  let fastest: { car: Car; time: number; lap: number } | null = null;

  const leaderName = order[0] ? name(order[0]) : '';
  log(0, 'start', `Lights out${startsWet ? ' on a wet track' : ''}. ${leaderName} starts from pole.`, []);

  const retire = (car: Car, lap: number, reason: string) => {
    car.running = false;
    car.retiredLap = lap;
    car.retirementReason = reason;
  };

  const deployNeutralisation = (lap: number, severity: 'crash' | 'mechanical') => {
    if (control.status !== 'green' || lap >= laps - 1) return;
    const scChance = severity === 'crash' ? (track.street ? 0.8 : 0.6) : 0.12;
    const vscChance = severity === 'crash' ? 0.5 : 0.3;
    if (rng.chance(scChance)) {
      control.status = 'safetyCar';
      control.neutralLapsLeft = rng.int(3, 5);
      log(lap, 'safetyCar', 'Safety car deployed.', []);
    } else if (rng.chance(vscChance)) {
      control.status = 'virtualSafetyCar';
      control.neutralLapsLeft = rng.int(1, 3);
      log(lap, 'virtualSafetyCar', 'Virtual safety car.', []);
    }
  };

  const replan = (car: Car, lap: number) => {
    const remaining = laps - lap;
    if (car.compound === 'inter' || isSprint || remaining < 14) {
      car.strategy = { stints: [car.compound === 'inter' ? 'medium' : car.compound], stopLaps: [] };
      car.stint = 0;
      return;
    }
    const next = chooseStrategy(track, remaining, car.wear, track.pitLoss, rng);
    car.strategy = { stints: next.stints, stopLaps: next.stopLaps.map((l) => l + lap) };
    car.stint = 0;
  };

  const pickNextDry = (car: Car, remaining: number): DryCompound => {
    const planned = car.strategy.stints[car.stint + 1];
    if (planned) return planned;
    const options: DryCompound[] = remaining > 22 ? ['hard', 'medium'] : ['soft', 'medium'];
    const unused = options.find((c) => !car.usedDry.has(c));
    return unused ?? options[0] ?? 'medium';
  };

  for (let lap = 1; lap <= laps; lap++) {
    const weather: Weather = input.weatherByLap[lap - 1] ?? 'dry';
    const prevWeather: Weather = lap > 1 ? (input.weatherByLap[lap - 2] ?? 'dry') : weather;
    if (weather === 'wet') anyWet = true;
    if (weather === 'wet' && prevWeather === 'dry') log(lap, 'rain', 'Rain begins to fall.', []);
    if (weather === 'dry' && prevWeather === 'wet') {
      lastDryLap = lap;
      log(lap, 'drying', 'The track is drying.', []);
    }

    const lapStatus = control.status;
    const pitCost = new Map<string, number>();
    const raw = new Map<string, number>();

    for (const car of order) {
      if (!car.running) continue;
      const remaining = laps - lap;

      // Pit decisions
      let pitFor: Compound | null = null;
      const onSlicks = car.compound !== 'inter';
      if (weather === 'wet' && onSlicks) {
        if (rng.chance(0.45 + car.entrant.team.staff.operations / 200)) pitFor = 'inter';
      } else if (weather === 'wet' && !isSprint && remaining > 5) {
        const wornBy =
          tyreTimeLoss('inter', car.tyreAge, car.wear, track.baseLapTime) -
          tyreTimeLoss('inter', 0, car.wear, track.baseLapTime);
        if (wornBy * remaining > track.pitLoss + 2.5) pitFor = 'inter';
      } else if (weather === 'dry' && !onSlicks && lap - lastDryLap >= 2 && remaining > 2) {
        if (rng.chance(0.35 + car.entrant.team.staff.operations / 200)) {
          pitFor = pickNextDry(car, remaining);
        }
      } else if (weather === 'dry' && onSlicks && !isSprint && remaining > 1) {
        const plannedLap = car.strategy.stopLaps[car.stint];
        const life = COMPOUNDS[car.compound].life / car.wear;
        const neutral = lapStatus !== 'green';
        const mustUseSecond = !anyWet && car.usedDry.size < 2 && remaining <= 3;
        if (plannedLap !== undefined && lap >= plannedLap) pitFor = pickNextDry(car, remaining);
        else if (neutral && !car.stoppedThisSafetyCar && plannedLap !== undefined && plannedLap - lap <= 10) {
          pitFor = pickNextDry(car, remaining);
        } else if (car.tyreAge > life * 1.3 && remaining > 5) pitFor = pickNextDry(car, remaining);
        else if (mustUseSecond) pitFor = pickNextDry(car, remaining);
      }

      if (pitFor) {
        const statusFactor = lapStatus === 'safetyCar' ? 0.5 : lapStatus === 'virtualSafetyCar' ? 0.6 : 1;
        let stationary = 2.3 + (100 - car.entrant.team.car.pitCrew) * 0.03;
        const slow = rng.chance(0.04);
        if (slow) stationary += rng.range(2, 8);
        pitCost.set(car.id, track.pitLoss * statusFactor + stationary);
        const wasPlanned = pitFor !== 'inter' && car.strategy.stints[car.stint + 1] === pitFor;
        car.compound = pitFor;
        car.tyreAge = 0;
        car.stops++;
        if (lapStatus !== 'green') car.stoppedThisSafetyCar = true;
        if (pitFor !== 'inter') car.usedDry.add(pitFor);
        if (wasPlanned) car.stint++;
        else replan(car, lap);
        log(lap, 'pit', `${name(car)} pits for ${pitFor}s${slow ? ' (slow stop)' : ''}.`, [car.id]);
      }

      // Lap time
      const driver = weather === 'wet' ? car.driverWet : car.driverDry;
      let time = idealLapTime(track, car.carScore, driver, weather);
      time += tyreTimeLoss(car.compound, car.tyreAge, car.wear, track.baseLapTime);
      if (weather === 'wet' && car.compound !== 'inter') time += track.baseLapTime * 0.1;
      if (weather === 'dry' && car.compound === 'inter') time += track.baseLapTime * 0.05;
      time += track.baseLapTime * FUEL_EFFECT_PER_LAP * (laps - lap);
      const noiseSd = (0.12 + (100 - car.entrant.driver.stats.consistency) * 0.006) * (weather === 'wet' ? 1.8 : 1);
      time += Math.abs(rng.normal(0, noiseSd));
      if (lap === 1) {
        const starts = car.entrant.driver.stats.starts;
        time += track.baseLapTime * 0.04 + (car.grid - 1) * START_SPACING;
        time += rng.normal(0, 0.35) - (starts - 75) * 0.012;
      }
      time += car.pendingLoss;
      car.pendingLoss = 0;
      if (lapStatus === 'safetyCar') time = track.baseLapTime * SAFETY_CAR_LAP_FACTOR;
      if (lapStatus === 'virtualSafetyCar') time = Math.max(time, track.baseLapTime * VSC_LAP_FACTOR);

      if (lapStatus === 'green' && lap > 1 && !pitCost.has(car.id)) {
        if (!fastest || time < fastest.time) fastest = { car, time, lap };
        car.bestLap = car.bestLap === null ? time : Math.min(car.bestLap, time);
      }
      raw.set(car.id, time + (pitCost.get(car.id) ?? 0));
      car.tyreAge++;
    }

    // Incidents (not under the safety car)
    if (lapStatus !== 'safetyCar') {
      for (const car of order) {
        if (!car.running) continue;
        const wetFactor = weather === 'wet' ? 3 : 1;
        const lapOneFactor = lap === 1 ? 4 : 1;
        if (rng.chance(mechanicalChancePerRace(car) / laps)) {
          const reason = rng.pick(['Power unit', 'Gearbox', 'Hydraulics', 'Brakes', 'Electrics', 'Engine']);
          retire(car, lap, reason);
          log(lap, 'mechanical', `${name(car)} retires: ${reason.toLowerCase()} failure.`, [car.id]);
          deployNeutralisation(lap, 'mechanical');
        } else if (rng.chance((crashChancePerRace(car, track) * wetFactor * lapOneFactor) / laps)) {
          if (rng.chance(0.75)) {
            retire(car, lap, 'Accident');
            log(lap, 'crash', `${name(car)} crashes out.`, [car.id]);
            deployNeutralisation(lap, 'crash');
          } else {
            car.pendingLoss += rng.range(5, 15);
            log(lap, 'crash', `${name(car)} spins and loses time.`, [car.id]);
          }
        }
      }
    }

    // Running order
    const prevOrder = order.filter((c) => c.running);
    const newTotal = new Map<string, number>();
    for (const car of prevOrder) newTotal.set(car.id, car.total + (raw.get(car.id) ?? 0));
    const t = (c: Car) => newTotal.get(c.id) ?? Infinity;

    let resolved: Car[] = [];
    if (lapStatus === 'safetyCar') {
      // Field bunches up behind the safety car; only pit stops change places.
      const sorted = [...prevOrder].sort((a, b) => t(a) - t(b));
      for (let i = 1; i < sorted.length; i++) {
        const ahead = sorted[i - 1];
        const car = sorted[i];
        if (!ahead || !car) continue;
        const gap = t(car) - t(ahead);
        newTotal.set(car.id, t(ahead) + Math.max(0.4, gap * 0.4));
      }
      resolved = sorted;
    } else if (lapStatus === 'virtualSafetyCar') {
      resolved = [...prevOrder].sort((a, b) => t(a) - t(b));
    } else {
      for (const car of prevOrder) {
        resolved.push(car);
        let idx = resolved.length - 1;
        let attempts = 0;
        while (idx > 0 && attempts < 2) {
          const ahead = resolved[idx - 1];
          if (!ahead) break;
          const gap = t(car) - t(ahead);
          const pitInvolved = pitCost.has(car.id) || pitCost.has(ahead.id);
          if (pitInvolved) {
            if (gap < 0) {
              resolved[idx - 1] = car;
              resolved[idx] = ahead;
              idx--;
              continue;
            }
            break;
          }
          if (gap >= 0) {
            if (gap < 1) newTotal.set(car.id, t(car) + 0.15 * (1 - gap));
            break;
          }
          if (holdingBehind.get(car.id) === ahead.id) {
            newTotal.set(car.id, t(ahead) + ORDER_LOSS);
            break;
          }
          attempts++;
          const attacker = car.entrant.driver;
          const defender = ahead.entrant.driver;
          const aid = input.overtakeAid && lap > 2 ? 0.12 : 0;
          const chance = clamp(
            0.08 +
              -gap * 0.9 +
              track.overtaking * 0.45 +
              (attacker.stats.racecraft - defender.stats.defending) / 150 +
              aid +
              (lap === 1 ? 0.2 : 0),
            0.02,
            0.95,
          );
          if (rng.chance(chance)) {
            resolved[idx - 1] = car;
            resolved[idx] = ahead;
            newTotal.set(ahead.id, Math.max(t(ahead), t(car) + 0.2));
            const pos = idx;
            log(lap, 'overtake', `${name(car)} passes ${name(ahead)} for P${pos}.`, [car.id, ahead.id]);
            idx--;
            continue;
          }
          const collisionChance =
            0.012 * ((attacker.hidden.aggression + defender.hidden.aggression) / 100) *
            (1.2 - track.overtaking * 0.5) * (lap === 1 ? 3 : 1);
          if (rng.chance(collisionChance)) {
            const roll = rng.next();
            if (roll < 0.45) {
              car.pendingLoss += rng.range(3, 8);
              ahead.pendingLoss += rng.range(2, 5);
              log(lap, 'collision', `${name(car)} and ${name(ahead)} touch; both continue.`, [car.id, ahead.id]);
            } else {
              const victim = roll < 0.85 ? car : ahead;
              retire(victim, lap, 'Collision');
              log(lap, 'collision', `${name(car)} and ${name(ahead)} collide; ${name(victim)} is out.`, [car.id, ahead.id]);
              deployNeutralisation(lap, 'crash');
            }
          }
          newTotal.set(car.id, t(ahead) + 0.3 + rng.range(0, 0.3));
          break;
        }
      }
      if (kind === 'race' && !ordersGiven && lap >= Math.ceil(laps / 2)) {
        for (let i = 1; i < resolved.length; i++) {
          const ahead = resolved[i - 1];
          const behind = resolved[i];
          if (!ahead || !behind || !ahead.running || !behind.running) continue;
          if (!behind.entrant.teamOrders?.priority || !ahead.entrant.teamOrders) continue;
          if (ahead.entrant.team.id !== behind.entrant.team.id) continue;
          if (pitCost.has(ahead.id) || pitCost.has(behind.id) || t(behind) - t(ahead) > ORDER_GAP) continue;
          ordersGiven = true;
          if (ahead.entrant.teamOrders.obeys) {
            const lead = t(ahead);
            newTotal.set(behind.id, lead);
            newTotal.set(ahead.id, lead + ORDER_LOSS);
            resolved[i - 1] = behind;
            resolved[i] = ahead;
            holdingBehind.set(ahead.id, behind.id);
            log(lap, 'teamOrder', `${name(ahead)} lets ${name(behind)} through on team orders.`, [ahead.id, behind.id]);
          } else {
            log(lap, 'teamOrderIgnored', `${name(ahead)} ignores team orders to let ${name(behind)} by.`, [ahead.id, behind.id]);
          }
          break;
        }
      }
      resolved = resolved.filter((c) => c.running);
    }

    for (const car of cars) {
      if (car.running) car.total = t(car);
    }
    order = [...resolved.filter((c) => c.running), ...order.filter((c) => !c.running)];

    if (lapStatus !== 'green') {
      control.neutralLapsLeft--;
      if (control.neutralLapsLeft <= 0 && control.status !== 'green') {
        control.status = 'green';
        for (const car of cars) car.stoppedThisSafetyCar = false;
        log(lap, 'greenFlag', 'Green flag: racing resumes.', []);
      }
    }

    const running = order.filter((c) => c.running);
    const leaderTotal = running[0]?.total ?? 0;
    lapChart.push({
      lap,
      order: running.map((c) => c.id),
      gaps: running.map((c) => round3(c.total - leaderTotal)),
      status: lapStatus,
      weather,
    });
  }

  // Classification
  const finishers = cars.filter((c) => c.running).sort((a, b) => a.total - b.total);
  const winner = finishers[0];
  const winnerAvgLap = winner ? winner.total / laps : track.baseLapTime;
  const retired = cars
    .filter((c) => !c.running)
    .sort((a, b) => (b.retiredLap ?? 0) - (a.retiredLap ?? 0) || a.total - b.total);

  const entries: RaceEntry[] = [...finishers, ...retired].map((car, i) => {
    const lapsCompleted = car.running
      ? laps - Math.max(0, Math.floor((car.total - (winner?.total ?? car.total)) / winnerAvgLap))
      : (car.retiredLap ?? 1) - 1;
    return {
      driverId: car.id,
      teamId: car.entrant.team.id,
      grid: car.grid,
      position: i + 1,
      status: car.running ? 'finished' : 'dnf',
      lapsCompleted,
      totalTime: round3(car.total),
      points: 0,
      bestLap: car.bestLap === null ? null : round3(car.bestLap),
      fastestLap: fastest !== null && fastest.car === car,
      pitStops: car.stops,
      retirementReason: car.retirementReason,
    };
  });

  if (fastest) {
    log(fastest.lap, 'fastestLap', `Fastest lap: ${name(fastest.car)}, ${formatLap(fastest.time)}.`, [fastest.car.id]);
  }
  if (winner) log(laps, 'finish', `${name(winner)} wins.`, [winner.id]);

  return {
    kind,
    laps,
    weather: anyWet ? 'wet' : 'dry',
    entries,
    events,
    lapChart,
  };
}

export function formatLap(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
