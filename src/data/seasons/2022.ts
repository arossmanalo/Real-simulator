import type { SeasonData } from './types';

/**
 * 2022: entries, engines and calendar from the 2022 season page. New ground-
 * effect rules. Line-ups are the full-time pairs: Hülkenberg stood in for
 * Vettel at rounds 1-2. Sprints at Imola, Austria and São Paulo. Car ratings
 * follow the final constructors' order: Red Bull, Ferrari, Mercedes, Alpine,
 * McLaren, Alfa Romeo, Aston Martin, Haas, AlphaTauri, Williams.
 */
export const season2022: SeasonData = {
  year: 2022,
  engines: [
    { id: 'ferrari', name: 'Ferrari', power: 96, reliability: 80 },
    { id: 'honda', name: 'Honda RBPT', power: 96, reliability: 90 },
    { id: 'mercedes', name: 'Mercedes', power: 93, reliability: 90 },
    { id: 'renault', name: 'Renault', power: 92, reliability: 78 },
  ],
  teams: [
    {
      id: 'red_bull', name: 'Oracle Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'honda', budgetM: 145, reputation: 94, juniorOf: null,
      staff: { technical: 95, operations: 94 }, car: [93, 93, 93, 96, 89, 89, 91],
      drivers: ['verstappen', 'perez'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 145, reputation: 95, juniorOf: null,
      staff: { technical: 88, operations: 82 }, car: [92, 94, 92, 92, 86, 85, 90],
      drivers: ['leclerc', 'sainz'], reserves: [],
    },
    {
      id: 'mercedes', name: 'Mercedes-AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 145, reputation: 95, juniorOf: null,
      staff: { technical: 92, operations: 92 }, car: [88, 88, 88, 86, 84, 84, 86],
      drivers: ['hamilton', 'russell'], reserves: [],
    },
    {
      id: 'alpine', name: 'BWT Alpine F1 Team', shortName: 'Alpine', colour: '#0093cc',
      engineId: 'renault', budgetM: 145, reputation: 68, juniorOf: null,
      staff: { technical: 82, operations: 80 }, car: [85, 85, 85, 87, 81, 81, 83],
      drivers: ['alonso', 'ocon'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren F1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'mercedes', budgetM: 145, reputation: 82, juniorOf: null,
      staff: { technical: 85, operations: 86 }, car: [85, 85, 85, 85, 81, 81, 83],
      drivers: ['ricciardo', 'norris'], reserves: [],
    },
    {
      id: 'audi', name: 'Alfa Romeo F1 Team Orlen', shortName: 'Alfa Romeo', colour: '#900000',
      engineId: 'ferrari', budgetM: 130, reputation: 56, juniorOf: null,
      staff: { technical: 76, operations: 76 }, car: [83, 83, 83, 83, 79, 76, 81],
      drivers: ['bottas', 'zhou'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Aston Martin Aramco Cognizant F1 Team', shortName: 'Aston Martin', colour: '#229971',
      engineId: 'mercedes', budgetM: 145, reputation: 70, juniorOf: null,
      staff: { technical: 82, operations: 80 }, car: [82, 82, 82, 82, 78, 78, 80],
      drivers: ['vettel', 'stroll'], reserves: ['hulkenberg'],
    },
    {
      id: 'haas', name: 'Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 120, reputation: 50, juniorOf: null,
      staff: { technical: 72, operations: 74 }, car: [82, 82, 82, 82, 78, 78, 80],
      drivers: ['magnussen', 'schumacher'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Scuderia AlphaTauri', shortName: 'AlphaTauri', colour: '#2b4562',
      engineId: 'honda', budgetM: 135, reputation: 58, juniorOf: 'red_bull',
      staff: { technical: 78, operations: 80 }, car: [81, 81, 81, 81, 77, 77, 79],
      drivers: ['gasly', 'tsunoda'], reserves: [],
    },
    {
      id: 'williams', name: 'Williams Racing', shortName: 'Williams', colour: '#005aff',
      engineId: 'mercedes', budgetM: 135, reputation: 58, juniorOf: null,
      staff: { technical: 74, operations: 76 }, car: [79, 79, 79, 83, 75, 75, 77],
      drivers: ['latifi', 'albon'], reserves: ['de_vries'],
    },
  ],
  calendar: [
    ['bahrain', 'Bahrain Grand Prix', false],
    ['jeddah', 'Saudi Arabian Grand Prix', false],
    ['albert_park', 'Australian Grand Prix', false],
    ['imola', 'Emilia Romagna Grand Prix', true],
    ['miami', 'Miami Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['baku', 'Azerbaijan Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', true],
    ['paul_ricard', 'French Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['zandvoort', 'Dutch Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['marina_bay', 'Singapore Grand Prix', false],
    ['suzuka', 'Japanese Grand Prix', false],
    ['cota', 'United States Grand Prix', false],
    ['mexico', 'Mexico City Grand Prix', false],
    ['interlagos', 'São Paulo Grand Prix', true],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
