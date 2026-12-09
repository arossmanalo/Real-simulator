import type { SeasonData } from './types';

/**
 * 2020: entries, engines and the calendar as raced after the pandemic
 * rebuild, from the 2020 season page: two races each in Austria, Britain
 * and Bahrain (Sakhir on the outer circuit), plus Mugello, the Nürburgring,
 * Portimão, Imola and Istanbul. Toro Rosso become AlphaTauri. Car ratings
 * follow the final constructors' order: Mercedes, Red Bull, McLaren, Racing
 * Point, Renault, Ferrari, AlphaTauri, Alfa Romeo, Haas, Williams.
 */
export const season2020: SeasonData = {
  year: 2020,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 98, reliability: 91 },
    { id: 'honda', name: 'Honda', power: 94, reliability: 86 },
    { id: 'renault', name: 'Renault', power: 92, reliability: 80 },
    { id: 'ferrari', name: 'Ferrari', power: 87, reliability: 86 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes-AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 300, reputation: 95, juniorOf: null,
      staff: { technical: 95, operations: 91 }, car: [93, 94, 93, 93, 89, 89, 91],
      drivers: ['hamilton', 'bottas'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Aston Martin Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'honda', budgetM: 280, reputation: 90, juniorOf: null,
      staff: { technical: 92, operations: 94 }, car: [93, 93, 91, 91, 87, 87, 89],
      drivers: ['verstappen', 'albon'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren F1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'renault', budgetM: 200, reputation: 80, juniorOf: null,
      staff: { technical: 84, operations: 86 }, car: [86, 86, 86, 86, 82, 82, 84],
      drivers: ['sainz', 'norris'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'BWT Racing Point F1 Team', shortName: 'Racing Point', colour: '#f596c8',
      engineId: 'mercedes', budgetM: 140, reputation: 64, juniorOf: null,
      staff: { technical: 82, operations: 82 }, car: [85, 85, 85, 85, 83, 81, 83],
      drivers: ['perez', 'stroll'], reserves: ['hulkenberg'],
    },
    {
      id: 'alpine', name: 'Renault DP World F1 Team', shortName: 'Renault', colour: '#fff500',
      engineId: 'renault', budgetM: 200, reputation: 66, juniorOf: null,
      staff: { technical: 80, operations: 78 }, car: [84, 84, 84, 86, 80, 80, 82],
      drivers: ['ricciardo', 'ocon'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 330, reputation: 94, juniorOf: null,
      staff: { technical: 86, operations: 84 }, car: [85, 87, 85, 81, 81, 81, 83],
      drivers: ['vettel', 'leclerc'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Scuderia AlphaTauri', shortName: 'AlphaTauri', colour: '#2b4562',
      engineId: 'honda', budgetM: 130, reputation: 58, juniorOf: 'red_bull',
      staff: { technical: 80, operations: 80 }, car: [84, 84, 84, 84, 80, 80, 82],
      drivers: ['gasly', 'kvyat'], reserves: [],
    },
    {
      id: 'audi', name: 'Alfa Romeo Racing Orlen', shortName: 'Alfa Romeo', colour: '#900000',
      engineId: 'ferrari', budgetM: 120, reputation: 55, juniorOf: null,
      staff: { technical: 74, operations: 74 }, car: [79, 79, 79, 79, 75, 75, 77],
      drivers: ['raikkonen', 'giovinazzi'], reserves: [],
    },
    {
      id: 'haas', name: 'Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 120, reputation: 50, juniorOf: null,
      staff: { technical: 72, operations: 72 }, car: [78, 78, 78, 78, 74, 74, 76],
      drivers: ['grosjean', 'magnussen'], reserves: ['fittipaldi'],
    },
    {
      id: 'williams', name: 'Williams Racing', shortName: 'Williams', colour: '#005aff',
      engineId: 'mercedes', budgetM: 110, reputation: 58, juniorOf: null,
      staff: { technical: 70, operations: 72 }, car: [78, 78, 78, 78, 74, 74, 76],
      drivers: ['russell', 'latifi'], reserves: ['aitken'],
    },
  ],
  calendar: [
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['red_bull_ring', 'Styrian Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['silverstone', '70th Anniversary Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['mugello', 'Tuscan Grand Prix', false],
    ['sochi', 'Russian Grand Prix', false],
    ['nurburgring', 'Eifel Grand Prix', false],
    ['portimao', 'Portuguese Grand Prix', false],
    ['imola', 'Emilia Romagna Grand Prix', false],
    ['istanbul', 'Turkish Grand Prix', false],
    ['bahrain', 'Bahrain Grand Prix', false],
    ['bahrain_outer', 'Sakhir Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
