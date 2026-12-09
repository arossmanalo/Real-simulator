import type { SeasonData } from './types';

/**
 * 2024: entries, engines and calendar from the 2024 season page. Six sprints.
 * Car ratings follow the final constructors' order: McLaren, Ferrari, Red
 * Bull, Mercedes, Aston Martin, Alpine, Haas, RB, Williams, Sauber. Red
 * Bull start the year strongest and McLaren catch up through upgrades.
 */
export const season2024: SeasonData = {
  year: 2024,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 96, reliability: 90 },
    { id: 'honda', name: 'Honda RBPT', power: 95, reliability: 90 },
    { id: 'ferrari', name: 'Ferrari', power: 96, reliability: 88 },
    { id: 'renault', name: 'Renault', power: 90, reliability: 82 },
  ],
  teams: [
    {
      id: 'mclaren', name: 'McLaren Formula 1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'mercedes', budgetM: 145, reputation: 86, juniorOf: null,
      staff: { technical: 92, operations: 90 }, car: [95, 93, 93, 93, 91, 89, 91],
      drivers: ['norris', 'piastri'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 145, reputation: 95, juniorOf: null,
      staff: { technical: 90, operations: 86 }, car: [92, 93, 92, 92, 90, 88, 90],
      drivers: ['leclerc', 'sainz'], reserves: ['bearman'],
    },
    {
      id: 'red_bull', name: 'Oracle Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'honda', budgetM: 145, reputation: 96, juniorOf: null,
      staff: { technical: 95, operations: 95 }, car: [92, 90, 92, 94, 88, 88, 90],
      drivers: ['verstappen', 'perez'], reserves: [],
    },
    {
      id: 'mercedes', name: 'Mercedes-AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 145, reputation: 94, juniorOf: null,
      staff: { technical: 92, operations: 92 }, car: [92, 91, 91, 91, 86, 87, 89],
      drivers: ['hamilton', 'russell'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Aston Martin Aramco F1 Team', shortName: 'Aston Martin', colour: '#229971',
      engineId: 'mercedes', budgetM: 145, reputation: 74, juniorOf: null,
      staff: { technical: 84, operations: 82 }, car: [84, 84, 84, 84, 80, 80, 82],
      drivers: ['alonso', 'stroll'], reserves: [],
    },
    {
      id: 'alpine', name: 'BWT Alpine F1 Team', shortName: 'Alpine', colour: '#0093cc',
      engineId: 'renault', budgetM: 145, reputation: 66, juniorOf: null,
      staff: { technical: 78, operations: 78 }, car: [82, 82, 82, 82, 78, 78, 80],
      drivers: ['gasly', 'ocon'], reserves: [],
    },
    {
      id: 'haas', name: 'MoneyGram Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 130, reputation: 50, juniorOf: null,
      staff: { technical: 74, operations: 76 }, car: [82, 82, 82, 82, 78, 78, 80],
      drivers: ['magnussen', 'hulkenberg'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Visa Cash App RB F1 Team', shortName: 'RB', colour: '#6692ff',
      engineId: 'honda', budgetM: 140, reputation: 60, juniorOf: 'red_bull',
      staff: { technical: 80, operations: 80 }, car: [81, 81, 81, 81, 77, 77, 79],
      drivers: ['ricciardo', 'tsunoda'], reserves: ['lawson'],
    },
    {
      id: 'williams', name: 'Williams Racing', shortName: 'Williams', colour: '#005aff',
      engineId: 'mercedes', budgetM: 140, reputation: 60, juniorOf: null,
      staff: { technical: 76, operations: 76 }, car: [80, 77, 80, 84, 76, 76, 78],
      drivers: ['albon', 'sargeant'], reserves: ['colapinto'],
    },
    {
      id: 'audi', name: 'Stake F1 Team Kick Sauber', shortName: 'Sauber', colour: '#52e252',
      engineId: 'ferrari', budgetM: 135, reputation: 56, juniorOf: null,
      staff: { technical: 74, operations: 70 }, car: [78, 78, 78, 78, 74, 74, 70],
      drivers: ['bottas', 'zhou'], reserves: [],
    },
  ],
  calendar: [
    ['bahrain', 'Bahrain Grand Prix', false],
    ['jeddah', 'Saudi Arabian Grand Prix', false],
    ['albert_park', 'Australian Grand Prix', false],
    ['suzuka', 'Japanese Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', true],
    ['miami', 'Miami Grand Prix', true],
    ['imola', 'Emilia Romagna Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', true],
    ['silverstone', 'British Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['zandvoort', 'Dutch Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['baku', 'Azerbaijan Grand Prix', false],
    ['marina_bay', 'Singapore Grand Prix', false],
    ['cota', 'United States Grand Prix', true],
    ['mexico', 'Mexico City Grand Prix', false],
    ['interlagos', 'São Paulo Grand Prix', true],
    ['las_vegas', 'Las Vegas Grand Prix', false],
    ['lusail', 'Qatar Grand Prix', true],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
