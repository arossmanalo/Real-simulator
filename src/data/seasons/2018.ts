import type { SeasonData } from './types';

/**
 * 2018: entries, engines and calendar from the 2018 season page. McLaren
 * switch to Renault and Toro Rosso to Honda. Force India became Racing Point
 * Force India mid-season; the lineage is kept. Car ratings follow the final
 * constructors' order: Mercedes, Ferrari, Red Bull, Renault, Haas, McLaren,
 * Force India, Sauber, Toro Rosso, Williams.
 */
export const season2018: SeasonData = {
  year: 2018,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 97, reliability: 90 },
    { id: 'ferrari', name: 'Ferrari', power: 97, reliability: 86 },
    { id: 'renault', name: 'Renault', power: 89, reliability: 76 },
    { id: 'honda', name: 'Honda', power: 86, reliability: 74 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes AMG Petronas Motorsport', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 300, reputation: 92, juniorOf: null,
      staff: { technical: 93, operations: 90 }, car: [93, 92, 92, 92, 88, 88, 90],
      drivers: ['hamilton', 'bottas'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 330, reputation: 95, juniorOf: null,
      staff: { technical: 89, operations: 85 }, car: [92, 92, 92, 93, 88, 88, 90],
      drivers: ['vettel', 'raikkonen'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Aston Martin Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'renault', budgetM: 280, reputation: 90, juniorOf: null,
      staff: { technical: 92, operations: 93 }, car: [93, 95, 91, 88, 87, 87, 89],
      drivers: ['ricciardo', 'verstappen'], reserves: [],
    },
    {
      id: 'alpine', name: 'Renault Sport Formula One Team', shortName: 'Renault', colour: '#fff500',
      engineId: 'renault', budgetM: 200, reputation: 66, juniorOf: null,
      staff: { technical: 80, operations: 76 }, car: [84, 84, 84, 84, 80, 80, 82],
      drivers: ['hulkenberg', 'sainz'], reserves: [],
    },
    {
      id: 'haas', name: 'Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 125, reputation: 52, juniorOf: null,
      staff: { technical: 76, operations: 74 }, car: [82, 82, 82, 82, 75, 78, 80],
      drivers: ['grosjean', 'magnussen'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren F1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'renault', budgetM: 220, reputation: 78, juniorOf: null,
      staff: { technical: 78, operations: 82 }, car: [81, 81, 81, 78, 77, 77, 79],
      drivers: ['alonso', 'vandoorne'], reserves: ['norris'],
    },
    {
      id: 'aston_martin', name: 'Sahara Force India F1 Team', shortName: 'Force India', colour: '#f596c8',
      engineId: 'mercedes', budgetM: 100, reputation: 62, juniorOf: null,
      staff: { technical: 80, operations: 82 }, car: [82, 82, 82, 82, 81, 78, 80],
      drivers: ['perez', 'ocon'], reserves: [],
    },
    {
      id: 'audi', name: 'Alfa Romeo Sauber F1 Team', shortName: 'Sauber', colour: '#006eff',
      engineId: 'ferrari', budgetM: 100, reputation: 50, juniorOf: null,
      staff: { technical: 74, operations: 72 }, car: [80, 80, 80, 80, 76, 76, 78],
      drivers: ['ericsson', 'leclerc'], reserves: ['giovinazzi'],
    },
    {
      id: 'racing_bulls', name: 'Scuderia Toro Rosso', shortName: 'Toro Rosso', colour: '#5b7fb0',
      engineId: 'honda', budgetM: 120, reputation: 56, juniorOf: 'red_bull',
      staff: { technical: 76, operations: 76 }, car: [79, 79, 79, 79, 75, 75, 77],
      drivers: ['gasly', 'hartley'], reserves: [],
    },
    {
      id: 'williams', name: 'Williams Martini Racing', shortName: 'Williams', colour: '#00a3e0',
      engineId: 'mercedes', budgetM: 120, reputation: 62, juniorOf: null,
      staff: { technical: 70, operations: 72 }, car: [74, 77, 77, 81, 73, 73, 75],
      drivers: ['stroll', 'sirotkin'], reserves: ['kubica'],
    },
  ],
  calendar: [
    ['albert_park', 'Australian Grand Prix', false],
    ['bahrain', 'Bahrain Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', false],
    ['baku', 'Azerbaijan Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['paul_ricard', 'French Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['hockenheim', 'German Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['marina_bay', 'Singapore Grand Prix', false],
    ['sochi', 'Russian Grand Prix', false],
    ['suzuka', 'Japanese Grand Prix', false],
    ['cota', 'United States Grand Prix', false],
    ['mexico', 'Mexican Grand Prix', false],
    ['interlagos', 'Brazilian Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
