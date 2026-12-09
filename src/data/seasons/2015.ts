import type { SeasonData } from './types';

/**
 * 2015: entries, engines and calendar from the 2015 season page. Line-ups are
 * the full-time pairs: Alonso missed round 1 (Magnussen stood in) and Bottas
 * did not start it; Manor did not take the start in Australia. Car ratings
 * follow the final constructors' order: Mercedes, Ferrari, Williams, Red Bull,
 * Force India, Lotus, Toro Rosso, Sauber, McLaren, Marussia.
 */
export const season2015: SeasonData = {
  year: 2015,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 97, reliability: 90 },
    { id: 'ferrari', name: 'Ferrari', power: 92, reliability: 85 },
    { id: 'renault', name: 'Renault', power: 84, reliability: 72 },
    { id: 'honda', name: 'Honda', power: 74, reliability: 58 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 300, reputation: 86, juniorOf: null,
      staff: { technical: 93, operations: 90 }, car: [91, 91, 91, 91, 87, 89, 89],
      drivers: ['hamilton', 'rosberg'], reserves: ['wehrlein'],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 330, reputation: 95, juniorOf: null,
      staff: { technical: 86, operations: 84 }, car: [88, 88, 88, 88, 88, 84, 86],
      drivers: ['vettel', 'raikkonen'], reserves: [],
    },
    {
      id: 'williams', name: 'Williams Martini Racing', shortName: 'Williams', colour: '#00a3e0',
      engineId: 'mercedes', budgetM: 140, reputation: 72, juniorOf: null,
      staff: { technical: 80, operations: 74 }, car: [84, 80, 84, 91, 80, 80, 82],
      drivers: ['massa', 'bottas'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Infiniti Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'renault', budgetM: 290, reputation: 90, juniorOf: null,
      staff: { technical: 92, operations: 92 }, car: [91, 91, 88, 81, 84, 84, 86],
      drivers: ['ricciardo', 'kvyat'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Sahara Force India F1 Team', shortName: 'Force India', colour: '#f28c28',
      engineId: 'mercedes', budgetM: 110, reputation: 60, juniorOf: null,
      staff: { technical: 78, operations: 80 }, car: [82, 82, 82, 82, 82, 78, 80],
      drivers: ['perez', 'hulkenberg'], reserves: [],
    },
    {
      id: 'alpine', name: 'Lotus F1 Team', shortName: 'Lotus', colour: '#c9a227',
      engineId: 'mercedes', budgetM: 140, reputation: 60, juniorOf: null,
      staff: { technical: 74, operations: 74 }, car: [81, 81, 81, 81, 77, 77, 79],
      drivers: ['grosjean', 'maldonado'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Scuderia Toro Rosso', shortName: 'Toro Rosso', colour: '#5b7fb0',
      engineId: 'renault', budgetM: 120, reputation: 56, juniorOf: 'red_bull',
      staff: { technical: 78, operations: 76 }, car: [85, 85, 83, 79, 79, 79, 81],
      drivers: ['verstappen', 'sainz'], reserves: [],
    },
    {
      id: 'audi', name: 'Sauber F1 Team', shortName: 'Sauber', colour: '#006eff',
      engineId: 'ferrari', budgetM: 100, reputation: 52, juniorOf: null,
      staff: { technical: 70, operations: 72 }, car: [78, 78, 78, 78, 74, 74, 76],
      drivers: ['nasr', 'ericsson'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren Honda', shortName: 'McLaren', colour: '#b4b8bc',
      engineId: 'honda', budgetM: 250, reputation: 84, juniorOf: null,
      staff: { technical: 82, operations: 84 }, car: [82, 80, 80, 80, 76, 68, 78],
      drivers: ['alonso', 'button'], reserves: ['vandoorne', 'magnussen'],
    },
    {
      id: 'manor', name: 'Manor Marussia F1 Team', shortName: 'Manor', colour: '#9c1c2e',
      engineId: 'ferrari', budgetM: 60, reputation: 32, juniorOf: null,
      staff: { technical: 60, operations: 64 }, car: [69, 69, 69, 69, 65, 65, 67],
      drivers: ['merhi', 'stevens'], reserves: ['rossi'],
    },
  ],
  calendar: [
    ['albert_park', 'Australian Grand Prix', false],
    ['sepang', 'Malaysian Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', false],
    ['bahrain', 'Bahrain Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['marina_bay', 'Singapore Grand Prix', false],
    ['suzuka', 'Japanese Grand Prix', false],
    ['sochi', 'Russian Grand Prix', false],
    ['cota', 'United States Grand Prix', false],
    ['mexico', 'Mexican Grand Prix', false],
    ['interlagos', 'Brazilian Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
