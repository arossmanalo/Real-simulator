import type { SeasonData } from './types';

/**
 * 2021: entries, engines and calendar from the 2021 season page. The cost
 * cap starts; Racing Point become Aston Martin, Renault become Alpine and
 * McLaren switch to Mercedes. Sprint qualifying at Silverstone, Monza and
 * São Paulo. Car ratings follow the final constructors' order: Mercedes,
 * Red Bull, Ferrari, McLaren, Alpine, AlphaTauri, Aston Martin, Williams,
 * Alfa Romeo, Haas.
 */
export const season2021: SeasonData = {
  year: 2021,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 96, reliability: 88 },
    { id: 'honda', name: 'Honda', power: 96, reliability: 88 },
    { id: 'ferrari', name: 'Ferrari', power: 92, reliability: 86 },
    { id: 'renault', name: 'Renault', power: 89, reliability: 82 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes-AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 145, reputation: 95, juniorOf: null,
      staff: { technical: 95, operations: 90 }, car: [93, 92, 92, 92, 88, 88, 90],
      drivers: ['hamilton', 'bottas'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Red Bull Racing Honda', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'honda', budgetM: 145, reputation: 92, juniorOf: null,
      staff: { technical: 94, operations: 94 }, car: [93, 95, 93, 92, 89, 89, 91],
      drivers: ['verstappen', 'perez'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 145, reputation: 94, juniorOf: null,
      staff: { technical: 86, operations: 84 }, car: [87, 89, 87, 87, 83, 83, 85],
      drivers: ['leclerc', 'sainz'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren F1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'mercedes', budgetM: 145, reputation: 82, juniorOf: null,
      staff: { technical: 85, operations: 86 }, car: [86, 84, 86, 88, 82, 82, 84],
      drivers: ['ricciardo', 'norris'], reserves: [],
    },
    {
      id: 'alpine', name: 'Alpine F1 Team', shortName: 'Alpine', colour: '#0093cc',
      engineId: 'renault', budgetM: 145, reputation: 66, juniorOf: null,
      staff: { technical: 80, operations: 80 }, car: [84, 84, 84, 84, 80, 80, 82],
      drivers: ['alonso', 'ocon'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Scuderia AlphaTauri', shortName: 'AlphaTauri', colour: '#2b4562',
      engineId: 'honda', budgetM: 135, reputation: 58, juniorOf: 'red_bull',
      staff: { technical: 80, operations: 80 }, car: [85, 85, 85, 85, 81, 81, 83],
      drivers: ['gasly', 'tsunoda'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Aston Martin Cognizant F1 Team', shortName: 'Aston Martin', colour: '#229971',
      engineId: 'mercedes', budgetM: 145, reputation: 70, juniorOf: null,
      staff: { technical: 82, operations: 80 }, car: [83, 83, 83, 83, 79, 79, 81],
      drivers: ['vettel', 'stroll'], reserves: ['hulkenberg'],
    },
    {
      id: 'williams', name: 'Williams Racing', shortName: 'Williams', colour: '#005aff',
      engineId: 'mercedes', budgetM: 135, reputation: 58, juniorOf: null,
      staff: { technical: 74, operations: 76 }, car: [80, 80, 80, 83, 76, 76, 78],
      drivers: ['russell', 'latifi'], reserves: [],
    },
    {
      id: 'audi', name: 'Alfa Romeo Racing Orlen', shortName: 'Alfa Romeo', colour: '#900000',
      engineId: 'ferrari', budgetM: 130, reputation: 55, juniorOf: null,
      staff: { technical: 74, operations: 74 }, car: [80, 80, 80, 80, 76, 76, 78],
      drivers: ['raikkonen', 'giovinazzi'], reserves: ['kubica'],
    },
    {
      id: 'haas', name: 'Uralkali Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 120, reputation: 48, juniorOf: null,
      staff: { technical: 68, operations: 72 }, car: [75, 75, 75, 75, 71, 71, 73],
      drivers: ['mazepin', 'schumacher'], reserves: [],
    },
  ],
  calendar: [
    ['bahrain', 'Bahrain Grand Prix', false],
    ['imola', 'Emilia Romagna Grand Prix', false],
    ['portimao', 'Portuguese Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['baku', 'Azerbaijan Grand Prix', false],
    ['paul_ricard', 'French Grand Prix', false],
    ['red_bull_ring', 'Styrian Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', true],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['zandvoort', 'Dutch Grand Prix', false],
    ['monza', 'Italian Grand Prix', true],
    ['sochi', 'Russian Grand Prix', false],
    ['istanbul', 'Turkish Grand Prix', false],
    ['cota', 'United States Grand Prix', false],
    ['mexico', 'Mexico City Grand Prix', false],
    ['interlagos', 'São Paulo Grand Prix', true],
    ['lusail', 'Qatar Grand Prix', false],
    ['jeddah', 'Saudi Arabian Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
