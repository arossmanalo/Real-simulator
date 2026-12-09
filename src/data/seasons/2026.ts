import type { SeasonData } from './types';

/**
 * 2026: line-ups, engines and the calendar as raced, from the 2026 season page.
 * The Saudi Arabian GP was cancelled and the Bahrain GP was held at Sepang.
 * Car ratings follow the top of the constructors' order (Mercedes, Ferrari,
 * Red Bull, McLaren); the lower order is estimated from drivers' points.
 */
export const season2026: SeasonData = {
  year: 2026,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 95, reliability: 88 },
    { id: 'ferrari', name: 'Ferrari', power: 91, reliability: 86 },
    { id: 'red_bull_ford', name: 'Red Bull Ford', power: 90, reliability: 80 },
    { id: 'honda', name: 'Honda', power: 84, reliability: 74 },
    { id: 'audi', name: 'Audi', power: 85, reliability: 78 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes-AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 215, reputation: 90, juniorOf: null,
      staff: { technical: 90, operations: 88 }, car: [92, 91, 92, 92, 88, 88, 88],
      drivers: ['russell', 'antonelli'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari HP', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 215, reputation: 95, juniorOf: null,
      staff: { technical: 88, operations: 86 }, car: [90, 90, 90, 88, 86, 86, 88],
      drivers: ['leclerc', 'hamilton'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Oracle Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'red_bull_ford', budgetM: 215, reputation: 90, juniorOf: null,
      staff: { technical: 86, operations: 92 }, car: [90, 89, 89, 89, 84, 82, 92],
      drivers: ['verstappen', 'hadjar'], reserves: ['tsunoda'],
    },
    {
      id: 'mclaren', name: 'McLaren Mastercard F1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'mercedes', budgetM: 215, reputation: 90, juniorOf: null,
      staff: { technical: 90, operations: 90 }, car: [91, 91, 89, 86, 88, 86, 90],
      drivers: ['norris', 'piastri'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Visa Cash App Racing Bulls F1 Team', shortName: 'Racing Bulls', colour: '#6692ff',
      engineId: 'red_bull_ford', budgetM: 180, reputation: 62, juniorOf: 'red_bull',
      staff: { technical: 80, operations: 82 }, car: [85, 84, 84, 85, 82, 80, 84],
      drivers: ['lawson', 'lindblad'], reserves: [],
    },
    {
      id: 'alpine', name: 'BWT Alpine F1 Team', shortName: 'Alpine', colour: '#0093cc',
      engineId: 'mercedes', budgetM: 200, reputation: 68, juniorOf: null,
      staff: { technical: 80, operations: 78 }, car: [84, 83, 83, 84, 82, 82, 80],
      drivers: ['gasly', 'colapinto'], reserves: [],
    },
    {
      id: 'haas', name: 'TGR Haas F1 Team', shortName: 'Haas', colour: '#9ea2a6',
      engineId: 'ferrari', budgetM: 170, reputation: 55, juniorOf: null,
      staff: { technical: 76, operations: 78 }, car: [83, 82, 82, 84, 82, 82, 80],
      drivers: ['ocon', 'bearman'], reserves: ['hirakawa'],
    },
    {
      id: 'williams', name: 'Atlassian Williams F1 Team', shortName: 'Williams', colour: '#1868db',
      engineId: 'mercedes', budgetM: 200, reputation: 70, juniorOf: null,
      staff: { technical: 80, operations: 76 }, car: [82, 82, 82, 85, 80, 82, 78],
      drivers: ['albon', 'sainz'], reserves: [],
    },
    {
      id: 'audi', name: 'Audi Revolut F1 Team', shortName: 'Audi', colour: '#f05a28',
      engineId: 'audi', budgetM: 215, reputation: 68, juniorOf: null,
      staff: { technical: 80, operations: 78 }, car: [82, 82, 80, 82, 80, 78, 80],
      drivers: ['hulkenberg', 'bortoleto'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Aston Martin Aramco F1 Team', shortName: 'Aston Martin', colour: '#229971',
      engineId: 'honda', budgetM: 215, reputation: 72, juniorOf: null,
      staff: { technical: 86, operations: 82 }, car: [83, 82, 82, 80, 80, 76, 84],
      drivers: ['alonso', 'stroll'], reserves: [],
    },
    {
      id: 'cadillac', name: 'Cadillac Formula 1 Team', shortName: 'Cadillac', colour: '#e6e6e6',
      engineId: 'ferrari', budgetM: 200, reputation: 50, juniorOf: null,
      staff: { technical: 74, operations: 74 }, car: [80, 79, 79, 80, 78, 78, 76],
      drivers: ['perez', 'bottas'], reserves: [],
    },
  ],
  calendar: [
    ['albert_park', 'Australian Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', true],
    ['suzuka', 'Japanese Grand Prix', false],
    ['miami', 'Miami Grand Prix', true],
    ['montreal', 'Canadian Grand Prix', true],
    ['monaco', 'Monaco Grand Prix', false],
    ['barcelona', 'Barcelona-Catalunya Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', true],
    ['spa', 'Belgian Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['zandvoort', 'Dutch Grand Prix', true],
    ['monza', 'Italian Grand Prix', false],
    ['madring', 'Spanish Grand Prix', false],
    ['baku', 'Azerbaijan Grand Prix', false],
    ['sepang', 'Bahrain Grand Prix (Sepang)', false],
    ['marina_bay', 'Singapore Grand Prix', true],
    ['cota', 'United States Grand Prix', false],
    ['mexico', 'Mexico City Grand Prix', false],
    ['interlagos', 'São Paulo Grand Prix', false],
    ['las_vegas', 'Las Vegas Grand Prix', false],
    ['lusail', 'Qatar Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
