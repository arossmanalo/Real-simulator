import { ageInSeason, clampRating, overallFromStats } from '../sim/ratings';
import type { Driver, DriverStats } from '../sim/types';

/**
 * Real drivers. Peak ratings are judgement calls about each driver at their
 * best; ratings for a given year are derived from age, so Verstappen in 2014
 * is a raw teenager and Alonso in 2026 has lost some speed.
 */
export interface DriverProfile {
  id: string;
  firstName: string;
  lastName: string;
  code: string;
  nationality: string;
  birthDate: string;
  /** First season with an F1 race start; null if they never raced in F1. */
  debut: number | null;
  /** Last real F1 season; null if still racing in 2026 or never raced. */
  last: number | null;
  /** pace, qualifying, racecraft, defending, consistency, tyreManagement, wet, starts */
  peak: [number, number, number, number, number, number, number, number];
  peakAge: number;
  declineRate: number;
  aggression: number;
  /** Years in which the driver was away from F1 and should not be in the pool. */
  absent?: number[];
}

type Peak = DriverProfile['peak'];

function d(
  id: string,
  firstName: string,
  lastName: string,
  code: string,
  nationality: string,
  birthDate: string,
  debut: number | null,
  last: number | null,
  peak: Peak,
  peakAge: number,
  declineRate: number,
  aggression: number,
  absent?: number[],
): DriverProfile {
  return {
    id, firstName, lastName, code, nationality, birthDate, debut, last,
    peak, peakAge, declineRate, aggression, absent,
  };
}

export const DRIVER_PROFILES: DriverProfile[] = [
  d('hamilton', 'Lewis', 'Hamilton', 'HAM', 'GBR', '1985-01-07', 2007, null, [96, 97, 95, 92, 95, 95, 98, 86], 30, 1.0, 55),
  d('rosberg', 'Nico', 'Rosberg', 'ROS', 'GER', '1985-06-27', 2006, 2016, [93, 95, 86, 85, 92, 88, 86, 82], 30, 1.5, 45),
  d('vettel', 'Sebastian', 'Vettel', 'VET', 'GER', '1987-07-03', 2007, 2022, [93, 94, 88, 84, 88, 90, 93, 85], 27, 1.6, 55),
  d('ricciardo', 'Daniel', 'Ricciardo', 'RIC', 'AUS', '1989-07-01', 2011, 2024, [91, 89, 95, 88, 87, 89, 88, 84], 28, 2.0, 65),
  d('alonso', 'Fernando', 'Alonso', 'ALO', 'ESP', '1981-07-29', 2001, null, [94, 92, 97, 96, 94, 94, 94, 90], 30, 0.6, 60, [2019, 2020]),
  d('raikkonen', 'Kimi', 'Räikkönen', 'RAI', 'FIN', '1979-10-17', 2001, 2021, [90, 88, 88, 90, 90, 92, 86, 82], 28, 1.0, 40),
  d('button', 'Jenson', 'Button', 'BUT', 'GBR', '1980-01-19', 2000, 2016, [89, 86, 90, 86, 91, 93, 95, 85], 30, 1.5, 35),
  d('magnussen', 'Kevin', 'Magnussen', 'MAG', 'DEN', '1992-10-05', 2014, 2024, [85, 86, 86, 90, 80, 82, 82, 86], 27, 1.5, 75, [2021]),
  d('massa', 'Felipe', 'Massa', 'MAS', 'BRA', '1981-04-25', 2002, 2017, [86, 87, 84, 84, 83, 84, 78, 82], 28, 1.5, 45),
  d('bottas', 'Valtteri', 'Bottas', 'BOT', 'FIN', '1989-08-28', 2013, null, [89, 91, 82, 84, 88, 87, 82, 78], 29, 1.5, 40),
  d('hulkenberg', 'Nico', 'Hülkenberg', 'HUL', 'GER', '1987-08-19', 2010, null, [87, 89, 84, 85, 86, 85, 88, 82], 29, 0.9, 50),
  d('perez', 'Sergio', 'Pérez', 'PER', 'MEX', '1990-01-26', 2011, null, [86, 82, 88, 88, 83, 95, 84, 84], 29, 1.5, 60, [2025]),
  d('grosjean', 'Romain', 'Grosjean', 'GRO', 'FRA', '1986-04-17', 2009, 2020, [86, 87, 82, 80, 76, 82, 78, 80], 28, 1.5, 70),
  d('maldonado', 'Pastor', 'Maldonado', 'MAL', 'VEN', '1985-03-09', 2011, 2015, [82, 84, 76, 78, 65, 74, 72, 76], 27, 2.0, 85),
  d('vergne', 'Jean-Éric', 'Vergne', 'VRG', 'FRA', '1990-04-25', 2012, 2014, [84, 83, 82, 80, 82, 82, 80, 80], 26, 2.0, 55),
  d('kvyat', 'Daniil', 'Kvyat', 'KVY', 'RUS', '1994-04-26', 2014, 2020, [84, 84, 83, 80, 78, 80, 78, 80], 26, 2.0, 70),
  d('gutierrez', 'Esteban', 'Gutiérrez', 'GUT', 'MEX', '1991-08-05', 2013, 2016, [77, 77, 75, 74, 76, 76, 72, 74], 26, 2.0, 50),
  d('sutil', 'Adrian', 'Sutil', 'SUT', 'GER', '1983-01-11', 2007, 2014, [80, 79, 78, 80, 80, 82, 84, 78], 28, 2.0, 45),
  d('bianchi', 'Jules', 'Bianchi', 'BIA', 'FRA', '1989-08-03', 2013, 2014, [86, 85, 82, 82, 82, 82, 82, 80], 27, 1.5, 55),
  d('chilton', 'Max', 'Chilton', 'CHI', 'GBR', '1991-04-21', 2013, 2014, [74, 73, 73, 74, 80, 76, 72, 74], 26, 2.0, 35),
  d('kobayashi', 'Kamui', 'Kobayashi', 'KOB', 'JPN', '1986-09-13', 2009, 2014, [80, 79, 86, 84, 76, 80, 78, 82], 27, 2.0, 75),
  d('ericsson', 'Marcus', 'Ericsson', 'ERI', 'SWE', '1990-09-02', 2014, 2018, [79, 78, 78, 79, 80, 80, 77, 78], 28, 1.5, 45),
  d('lotterer', 'André', 'Lotterer', 'LOT', 'GER', '1981-11-19', 2014, 2014, [78, 78, 78, 78, 80, 78, 78, 76], 30, 1.5, 45),
  d('di_resta', 'Paul', 'di Resta', 'DIR', 'GBR', '1986-04-16', 2011, 2017, [83, 82, 82, 82, 83, 84, 82, 80], 27, 1.5, 45),
  d('frijns', 'Robin', 'Frijns', 'FRI', 'NED', '1991-08-07', null, null, [82, 82, 80, 80, 80, 80, 82, 78], 27, 1.5, 50),
  d('verstappen', 'Max', 'Verstappen', 'VER', 'NED', '1997-09-30', 2015, null, [99, 98, 98, 95, 95, 94, 99, 88], 26, 1.0, 70),
  d('sainz', 'Carlos', 'Sainz', 'SAI', 'ESP', '1994-09-01', 2015, null, [89, 89, 89, 88, 90, 89, 86, 85], 29, 1.2, 50),
  d('nasr', 'Felipe', 'Nasr', 'NAS', 'BRA', '1992-12-21', 2015, 2016, [80, 79, 80, 78, 80, 81, 80, 78], 26, 2.0, 50),
  d('merhi', 'Roberto', 'Merhi', 'MER', 'ESP', '1991-03-22', 2015, 2015, [74, 73, 74, 74, 75, 74, 72, 72], 26, 2.0, 50),
  d('stevens', 'Will', 'Stevens', 'STE', 'GBR', '1991-09-10', 2014, 2015, [72, 72, 72, 73, 76, 74, 72, 72], 26, 2.0, 40),
  d('rossi', 'Alexander', 'Rossi', 'RSS', 'USA', '1991-09-25', 2015, 2015, [78, 77, 78, 78, 78, 77, 78, 76], 27, 1.5, 50),
  d('wehrlein', 'Pascal', 'Wehrlein', 'WEH', 'GER', '1994-10-18', 2016, 2017, [82, 82, 80, 79, 81, 82, 78, 78], 27, 1.5, 50),
  d('haryanto', 'Rio', 'Haryanto', 'HAR', 'INA', '1993-01-22', 2016, 2016, [72, 71, 72, 72, 75, 73, 70, 72], 26, 2.0, 45),
  d('palmer', 'Jolyon', 'Palmer', 'PAL', 'GBR', '1991-03-19', 2016, 2017, [77, 76, 76, 76, 78, 77, 74, 76], 27, 2.0, 45),
  d('ocon', 'Esteban', 'Ocon', 'OCO', 'FRA', '1996-09-17', 2016, null, [86, 86, 85, 88, 85, 85, 84, 84], 28, 1.2, 70, [2019]),
  d('vandoorne', 'Stoffel', 'Vandoorne', 'VAN', 'BEL', '1992-03-26', 2016, 2018, [84, 84, 82, 80, 84, 82, 80, 80], 27, 1.5, 45),
  d('gasly', 'Pierre', 'Gasly', 'GAS', 'FRA', '1996-02-07', 2017, null, [88, 87, 86, 85, 86, 86, 85, 84], 28, 1.2, 55),
  d('stroll', 'Lance', 'Stroll', 'STR', 'CAN', '1998-10-29', 2017, null, [82, 82, 80, 80, 79, 80, 88, 90], 27, 1.2, 55),
  d('giovinazzi', 'Antonio', 'Giovinazzi', 'GIO', 'ITA', '1993-12-14', 2017, 2021, [82, 83, 79, 78, 79, 80, 78, 78], 27, 1.5, 50, [2018]),
  d('hartley', 'Brendon', 'Hartley', 'HRT', 'NZL', '1989-11-10', 2017, 2018, [81, 80, 80, 80, 81, 80, 80, 78], 29, 1.5, 45),
  d('leclerc', 'Charles', 'Leclerc', 'LEC', 'MON', '1997-10-16', 2018, null, [96, 99, 91, 89, 89, 89, 92, 84], 27, 1.0, 60),
  d('sirotkin', 'Sergey', 'Sirotkin', 'SIR', 'RUS', '1995-08-27', 2018, 2018, [78, 78, 76, 77, 80, 78, 76, 76], 26, 2.0, 40),
  d('norris', 'Lando', 'Norris', 'NOR', 'GBR', '1999-11-13', 2019, null, [96, 96, 91, 88, 90, 92, 92, 86], 27, 1.0, 55),
  d('russell', 'George', 'Russell', 'RUS', 'GBR', '1998-02-15', 2019, null, [95, 97, 90, 90, 91, 90, 92, 86], 27, 1.0, 60),
  d('albon', 'Alexander', 'Albon', 'ALB', 'THA', '1996-03-23', 2019, null, [88, 87, 87, 86, 86, 89, 84, 82], 28, 1.2, 55, [2021]),
  d('kubica', 'Robert', 'Kubica', 'KUB', 'POL', '1984-12-07', 2006, 2021, [84, 84, 84, 82, 80, 82, 86, 80], 25, 1.5, 50, [2014, 2015, 2016, 2017, 2020]),
  d('latifi', 'Nicholas', 'Latifi', 'LAT', 'CAN', '1995-06-29', 2020, 2022, [76, 76, 75, 76, 78, 78, 74, 76], 26, 2.0, 40),
  d('aitken', 'Jack', 'Aitken', 'AIT', 'GBR', '1995-09-23', 2020, 2020, [76, 75, 75, 74, 76, 75, 74, 74], 26, 2.0, 45),
  d('fittipaldi', 'Pietro', 'Fittipaldi', 'FIT', 'BRA', '1996-06-25', 2020, 2020, [75, 74, 74, 74, 76, 75, 74, 74], 26, 2.0, 40),
  d('tsunoda', 'Yuki', 'Tsunoda', 'TSU', 'JPN', '2000-05-11', 2021, null, [88, 88, 86, 82, 81, 84, 84, 82], 26, 1.2, 70, [2026]),
  d('mazepin', 'Nikita', 'Mazepin', 'MAZ', 'RUS', '1999-03-02', 2021, 2021, [72, 72, 72, 70, 70, 72, 70, 74], 26, 2.0, 70),
  d('schumacher', 'Mick', 'Schumacher', 'MSC', 'GER', '1999-03-22', 2021, 2022, [80, 80, 78, 79, 74, 80, 79, 78], 27, 1.5, 55),
  d('zhou', 'Guanyu', 'Zhou', 'ZHO', 'CHN', '1999-05-30', 2022, 2024, [82, 81, 80, 82, 84, 83, 80, 80], 27, 1.5, 45),
  d('de_vries', 'Nyck', 'de Vries', 'DEV', 'NED', '1995-02-06', 2022, 2023, [79, 79, 78, 78, 78, 78, 80, 76], 27, 1.5, 50),
  d('piastri', 'Oscar', 'Piastri', 'PIA', 'AUS', '2001-04-06', 2023, null, [94, 94, 91, 90, 91, 92, 88, 85], 27, 1.0, 50),
  d('sargeant', 'Logan', 'Sargeant', 'SAR', 'USA', '2000-12-31', 2023, 2024, [76, 75, 75, 74, 72, 74, 72, 74], 26, 2.0, 50),
  d('lawson', 'Liam', 'Lawson', 'LAW', 'NZL', '2002-02-11', 2023, null, [86, 85, 86, 86, 82, 84, 82, 82], 27, 1.2, 70),
  d('bearman', 'Oliver', 'Bearman', 'BEA', 'GBR', '2005-05-08', 2024, null, [87, 86, 86, 84, 84, 85, 84, 82], 27, 1.2, 60),
  d('colapinto', 'Franco', 'Colapinto', 'COL', 'ARG', '2003-05-27', 2024, null, [84, 84, 84, 82, 79, 82, 80, 80], 27, 1.2, 65),
  d('antonelli', 'Andrea Kimi', 'Antonelli', 'ANT', 'ITA', '2006-08-25', 2025, null, [95, 96, 89, 86, 86, 88, 92, 84], 26, 1.0, 55),
  d('bortoleto', 'Gabriel', 'Bortoleto', 'BOR', 'BRA', '2004-10-14', 2025, null, [88, 88, 85, 84, 85, 86, 84, 82], 27, 1.2, 50),
  d('hadjar', 'Isack', 'Hadjar', 'HAD', 'FRA', '2004-09-28', 2025, null, [90, 91, 86, 84, 85, 86, 85, 82], 27, 1.2, 60),
  d('doohan', 'Jack', 'Doohan', 'DOO', 'AUS', '2003-01-20', 2025, 2025, [80, 80, 78, 78, 76, 78, 78, 76], 27, 1.5, 60),
  d('lindblad', 'Arvid', 'Lindblad', 'LIN', 'GBR', '2007-08-08', 2026, null, [89, 89, 86, 84, 83, 84, 84, 82], 26, 1.2, 60),
  d('camara', 'Rafael', 'Câmara', 'CAM', 'BRA', '2005-05-05', 2026, null, [86, 86, 84, 82, 82, 84, 82, 80], 27, 1.2, 55),
  d('hirakawa', 'Ryo', 'Hirakawa', 'HIR', 'JPN', '1994-03-07', 2026, null, [80, 80, 79, 78, 82, 80, 82, 78], 29, 1.2, 40),
  d('drugovich', 'Felipe', 'Drugovich', 'DRU', 'BRA', '2000-05-23', null, null, [82, 82, 81, 80, 82, 82, 80, 78], 27, 1.5, 45),
  d('pourchaire', 'Théo', 'Pourchaire', 'POU', 'FRA', '2003-08-20', null, null, [84, 84, 82, 80, 82, 82, 80, 80], 27, 1.5, 50),
  d('vesti', 'Frederik', 'Vesti', 'VES', 'DEN', '2002-01-13', null, null, [81, 82, 80, 78, 80, 80, 78, 78], 27, 1.5, 50),
  d('fornaroli', 'Leonardo', 'Fornaroli', 'FOR', 'ITA', '2004-12-03', null, null, [84, 84, 82, 82, 84, 84, 80, 80], 27, 1.5, 45),
  d('iwasa', 'Ayumu', 'Iwasa', 'IWA', 'JPN', '2001-09-22', null, null, [84, 84, 83, 80, 80, 82, 80, 80], 27, 1.5, 55),
  d('crawford', 'Jak', 'Crawford', 'CRA', 'USA', '2005-05-02', null, null, [84, 84, 83, 82, 80, 82, 82, 80], 27, 1.5, 55),
  d('browning', 'Luke', 'Browning', 'BRO', 'GBR', '2002-01-31', null, null, [83, 83, 82, 80, 80, 80, 80, 80], 27, 1.5, 50),
  d('dunne', 'Alex', 'Dunne', 'DUN', 'IRL', '2005-11-11', null, null, [85, 85, 84, 82, 80, 82, 82, 80], 27, 1.5, 65),
  d('aron', 'Paul', 'Aron', 'ARO', 'EST', '2004-02-04', null, null, [84, 84, 82, 80, 80, 82, 80, 80], 27, 1.5, 50),
  d('beganovic', 'Dino', 'Beganovic', 'BEG', 'SWE', '2004-01-19', null, null, [83, 83, 82, 80, 80, 82, 80, 78], 27, 1.5, 50),
  d('martins', 'Victor', 'Martins', 'MAR', 'FRA', '2001-06-16', null, null, [84, 84, 82, 82, 82, 82, 80, 80], 27, 1.5, 50),
  d('verschoor', 'Richard', 'Verschoor', 'VSC', 'NED', '2000-12-16', null, null, [80, 80, 80, 80, 82, 80, 78, 78], 27, 1.5, 50),
];

/**
 * Seasons where a real driver performed clearly above or below what their
 * age curve predicts. Applied to pace, qualifying and consistency.
 */
const FORM_ADJUSTMENTS: Record<string, Record<number, number>> = {
  antonelli: { 2026: 7 },
  kubica: { 2019: -6 },
};

export const PROFILES_BY_ID: Record<string, DriverProfile> = Object.fromEntries(
  DRIVER_PROFILES.map((p) => [p.id, p]),
);

/** Rating points gained per year of growth before the peak, per stat. */
const GROWTH_PER_YEAR = [0.6, 0.7, 1.2, 1.2, 1.8, 1.6, 0.9, 0.6];
/** How strongly each stat fades after the peak plateau (1 = full decline rate). */
const DECLINE_SHARE = [1, 1, 0.5, 0.4, 0.4, 0.3, 0.6, 0.5];
const PLATEAU_YEARS = 3;
const MAX_GROWTH_DEFICIT = 30;

/** Ratings of a profile at a given age, before experience. */
export function statsAtAge(profile: DriverProfile, age: number): Omit<DriverStats, 'experience'> {
  const values = profile.peak.map((peak, i) => {
    const growth = GROWTH_PER_YEAR[i] ?? 1;
    const declineShare = DECLINE_SHARE[i] ?? 1;
    if (age < profile.peakAge) {
      return peak - Math.min(MAX_GROWTH_DEFICIT, (profile.peakAge - age) * growth);
    }
    const yearsPastPlateau = age - profile.peakAge - PLATEAU_YEARS;
    if (yearsPastPlateau <= 0) return peak;
    return peak - yearsPastPlateau * profile.declineRate * declineShare;
  });
  const [pace, qualifying, racecraft, defending, consistency, tyreManagement, wet, starts] =
    values.map(clampRating);
  return {
    pace: pace ?? 50,
    qualifying: qualifying ?? 50,
    racecraft: racecraft ?? 50,
    defending: defending ?? 50,
    consistency: consistency ?? 50,
    tyreManagement: tyreManagement ?? 50,
    wet: wet ?? 50,
    starts: starts ?? 50,
  };
}

/** F1 seasons the driver had completed before the given year. */
export function seasonsRacedBefore(profile: DriverProfile, year: number): number {
  if (profile.debut === null || profile.debut >= year) return 0;
  const lastCounted = Math.min(year - 1, profile.last ?? year - 1);
  let seasons = 0;
  for (let y = profile.debut; y <= lastCounted; y++) {
    if (!profile.absent?.includes(y)) seasons++;
  }
  return seasons;
}

export function experienceFor(profile: DriverProfile, year: number): number {
  const seasons = seasonsRacedBefore(profile, year);
  if (seasons > 0) return clampRating(40 + seasons * 5.5);
  const age = ageInSeason(profile, year);
  return clampRating(20 + Math.max(0, age - 17) * 4);
}

/**
 * Whether a real driver belongs in the sim's pool in a given year without
 * being named in that season's data: old enough, not retired before then,
 * and not on a break from the sport.
 */
export function isInPool(profile: DriverProfile, year: number): boolean {
  if (ageInSeason(profile, year) < 17) return false;
  if (profile.last !== null && profile.last < year) return false;
  if (profile.absent?.includes(year)) return false;
  return true;
}

export function buildDriver(profile: DriverProfile, year: number): Driver {
  const age = ageInSeason(profile, year);
  const base = statsAtAge(profile, age);
  const form = FORM_ADJUSTMENTS[profile.id]?.[year] ?? 0;
  const stats: DriverStats = {
    ...base,
    pace: clampRating(base.pace + form),
    qualifying: clampRating(base.qualifying + form),
    consistency: clampRating(base.consistency + form),
    experience: experienceFor(profile, year),
  };
  const peakStats: DriverStats = { ...statsAtAge(profile, profile.peakAge), experience: 95 };
  return {
    id: profile.id,
    firstName: profile.firstName,
    lastName: profile.lastName,
    code: profile.code,
    nationality: profile.nationality,
    birthDate: profile.birthDate,
    isReal: true,
    status: 'junior',
    stats,
    hidden: {
      potential: overallFromStats(peakStats),
      peakAge: profile.peakAge,
      declineRate: profile.declineRate,
      aggression: profile.aggression,
      seasonForm: 0,
    },
    morale: 70,
    seasonsWithoutSeat: 0,
    career: [],
  };
}
