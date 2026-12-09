import type { SeasonData } from './types';

/**
 * 2014: opening-race line-ups, engines and calendar from the 2014 season page.
 * Car ratings reflect the final constructors' order: Mercedes, Red Bull,
 * Williams, Ferrari, McLaren, Force India, Toro Rosso, Lotus, Marussia,
 * Sauber, Caterham.
 */
export const season2014: SeasonData = {
  year: 2014,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 97, reliability: 88 },
    { id: 'ferrari', name: 'Ferrari', power: 88, reliability: 82 },
    { id: 'renault', name: 'Renault', power: 84, reliability: 72 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 300, reputation: 82, juniorOf: null,
      staff: { technical: 92, operations: 88 }, car: [92, 90, 92, 90, 86, 86, 88],
      drivers: ['hamilton', 'rosberg'], reserves: ['wehrlein'],
    },
    {
      id: 'red_bull', name: 'Infiniti Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'renault', budgetM: 300, reputation: 90, juniorOf: null,
      staff: { technical: 94, operations: 92 }, car: [94, 93, 90, 80, 82, 78, 92],
      drivers: ['vettel', 'ricciardo'], reserves: [],
    },
    {
      id: 'williams', name: 'Williams Martini Racing', shortName: 'Williams', colour: '#00a3e0',
      engineId: 'mercedes', budgetM: 140, reputation: 70, juniorOf: null,
      staff: { technical: 80, operations: 74 }, car: [84, 80, 82, 93, 80, 85, 76],
      drivers: ['massa', 'bottas'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 330, reputation: 95, juniorOf: null,
      staff: { technical: 82, operations: 84 }, car: [84, 84, 84, 82, 80, 84, 86],
      drivers: ['alonso', 'raikkonen'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren Mercedes', shortName: 'McLaren', colour: '#b4b8bc',
      engineId: 'mercedes', budgetM: 250, reputation: 86, juniorOf: null,
      staff: { technical: 82, operations: 84 }, car: [82, 80, 80, 86, 78, 84, 84],
      drivers: ['button', 'magnussen'], reserves: ['vandoorne'],
    },
    {
      id: 'aston_martin', name: 'Sahara Force India F1 Team', shortName: 'Force India', colour: '#f28c28',
      engineId: 'mercedes', budgetM: 110, reputation: 60, juniorOf: null,
      staff: { technical: 78, operations: 80 }, car: [80, 79, 80, 86, 85, 84, 80],
      drivers: ['hulkenberg', 'perez'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Scuderia Toro Rosso', shortName: 'Toro Rosso', colour: '#5b7fb0',
      engineId: 'renault', budgetM: 120, reputation: 55, juniorOf: 'red_bull',
      staff: { technical: 76, operations: 76 }, car: [80, 79, 77, 79, 76, 72, 78],
      drivers: ['vergne', 'kvyat'], reserves: [],
    },
    {
      id: 'alpine', name: 'Lotus F1 Team', shortName: 'Lotus', colour: '#c9a227',
      engineId: 'renault', budgetM: 160, reputation: 62, juniorOf: null,
      staff: { technical: 74, operations: 76 }, car: [77, 76, 73, 73, 75, 66, 76],
      drivers: ['grosjean', 'maldonado'], reserves: [],
    },
    {
      id: 'manor', name: 'Marussia F1 Team', shortName: 'Marussia', colour: '#9c1c2e',
      engineId: 'ferrari', budgetM: 70, reputation: 35, juniorOf: null,
      staff: { technical: 62, operations: 66 }, car: [72, 72, 71, 73, 72, 74, 72],
      drivers: ['bianchi', 'chilton'], reserves: ['rossi'],
    },
    {
      id: 'audi', name: 'Sauber F1 Team', shortName: 'Sauber', colour: '#8c8c8c',
      engineId: 'ferrari', budgetM: 100, reputation: 55, juniorOf: null,
      staff: { technical: 70, operations: 72 }, car: [74, 73, 72, 73, 72, 78, 74],
      drivers: ['sutil', 'gutierrez'], reserves: ['sirotkin'],
    },
    {
      id: 'caterham', name: 'Caterham F1 Team', shortName: 'Caterham', colour: '#0a7f3f',
      engineId: 'renault', budgetM: 70, reputation: 30, juniorOf: null,
      staff: { technical: 60, operations: 64 }, car: [69, 69, 69, 71, 70, 68, 70],
      drivers: ['kobayashi', 'ericsson'], reserves: ['frijns', 'stevens'],
    },
  ],
  calendar: [
    ['albert_park', 'Australian Grand Prix', false],
    ['sepang', 'Malaysian Grand Prix', false],
    ['bahrain', 'Bahrain Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['hockenheim', 'German Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['marina_bay', 'Singapore Grand Prix', false],
    ['suzuka', 'Japanese Grand Prix', false],
    ['sochi', 'Russian Grand Prix', false],
    ['cota', 'United States Grand Prix', false],
    ['interlagos', 'Brazilian Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
