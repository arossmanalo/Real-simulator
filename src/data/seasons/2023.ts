import type { SeasonData } from './types';

/**
 * 2023: entries, engines and calendar from the 2023 season page; the
 * cancelled Emilia Romagna GP is left out. Six sprints. Car ratings follow
 * the final constructors' order: Red Bull, Mercedes, Ferrari, McLaren, Aston
 * Martin, Alpine, Williams, AlphaTauri, Alfa Romeo, Haas.
 */
export const season2023: SeasonData = {
  year: 2023,
  engines: [
    { id: 'honda', name: 'Honda RBPT', power: 96, reliability: 92 },
    { id: 'ferrari', name: 'Ferrari', power: 96, reliability: 86 },
    { id: 'mercedes', name: 'Mercedes', power: 94, reliability: 90 },
    { id: 'renault', name: 'Renault', power: 91, reliability: 80 },
  ],
  teams: [
    {
      id: 'red_bull', name: 'Oracle Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'honda', budgetM: 145, reputation: 96, juniorOf: null,
      staff: { technical: 96, operations: 95 }, car: [96, 96, 96, 98, 94, 94, 94],
      drivers: ['verstappen', 'perez'], reserves: ['ricciardo'],
    },
    {
      id: 'mercedes', name: 'Mercedes-AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 145, reputation: 94, juniorOf: null,
      staff: { technical: 92, operations: 92 }, car: [88, 88, 88, 88, 84, 84, 86],
      drivers: ['hamilton', 'russell'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 145, reputation: 95, juniorOf: null,
      staff: { technical: 88, operations: 82 }, car: [88, 88, 88, 90, 81, 84, 86],
      drivers: ['leclerc', 'sainz'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren Formula 1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'mercedes', budgetM: 145, reputation: 82, juniorOf: null,
      staff: { technical: 88, operations: 90 }, car: [89, 87, 87, 87, 83, 83, 85],
      drivers: ['norris', 'piastri'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Aston Martin Aramco Cognizant F1 Team', shortName: 'Aston Martin', colour: '#229971',
      engineId: 'mercedes', budgetM: 145, reputation: 74, juniorOf: null,
      staff: { technical: 86, operations: 82 }, car: [87, 89, 87, 85, 83, 83, 85],
      drivers: ['alonso', 'stroll'], reserves: [],
    },
    {
      id: 'alpine', name: 'BWT Alpine F1 Team', shortName: 'Alpine', colour: '#0093cc',
      engineId: 'renault', budgetM: 145, reputation: 68, juniorOf: null,
      staff: { technical: 80, operations: 78 }, car: [83, 83, 83, 83, 79, 79, 81],
      drivers: ['gasly', 'ocon'], reserves: [],
    },
    {
      id: 'williams', name: 'Williams Racing', shortName: 'Williams', colour: '#005aff',
      engineId: 'mercedes', budgetM: 135, reputation: 58, juniorOf: null,
      staff: { technical: 76, operations: 76 }, car: [80, 77, 80, 85, 76, 76, 78],
      drivers: ['albon', 'sargeant'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Scuderia AlphaTauri', shortName: 'AlphaTauri', colour: '#2b4562',
      engineId: 'honda', budgetM: 135, reputation: 58, juniorOf: 'red_bull',
      staff: { technical: 78, operations: 80 }, car: [80, 80, 80, 80, 76, 76, 78],
      drivers: ['de_vries', 'tsunoda'], reserves: ['lawson'],
    },
    {
      id: 'audi', name: 'Alfa Romeo F1 Team Stake', shortName: 'Alfa Romeo', colour: '#900000',
      engineId: 'ferrari', budgetM: 130, reputation: 56, juniorOf: null,
      staff: { technical: 74, operations: 76 }, car: [79, 79, 79, 79, 75, 75, 77],
      drivers: ['bottas', 'zhou'], reserves: [],
    },
    {
      id: 'haas', name: 'MoneyGram Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 125, reputation: 50, juniorOf: null,
      staff: { technical: 72, operations: 74 }, car: [78, 78, 78, 78, 68, 74, 76],
      drivers: ['magnussen', 'hulkenberg'], reserves: [],
    },
  ],
  calendar: [
    ['bahrain', 'Bahrain Grand Prix', false],
    ['jeddah', 'Saudi Arabian Grand Prix', false],
    ['albert_park', 'Australian Grand Prix', false],
    ['baku', 'Azerbaijan Grand Prix', true],
    ['miami', 'Miami Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', true],
    ['silverstone', 'British Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', true],
    ['zandvoort', 'Dutch Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['marina_bay', 'Singapore Grand Prix', false],
    ['suzuka', 'Japanese Grand Prix', false],
    ['lusail', 'Qatar Grand Prix', true],
    ['cota', 'United States Grand Prix', true],
    ['mexico', 'Mexico City Grand Prix', false],
    ['interlagos', 'São Paulo Grand Prix', true],
    ['las_vegas', 'Las Vegas Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
