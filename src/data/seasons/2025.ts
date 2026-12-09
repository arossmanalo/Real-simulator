import type { SeasonData } from './types';

/**
 * 2025: entries, engines and calendar from the 2025 season page. Six sprints.
 * Line-ups are the round-1 pairs (Lawson and Tsunoda swapped after round 2,
 * and Colapinto replaced Doohan after round 6). Car ratings follow the final
 * constructors' order: McLaren, Mercedes, Red Bull, Ferrari, Williams, Racing
 * Bulls, Aston Martin, Haas, Sauber, Alpine.
 */
export const season2025: SeasonData = {
  year: 2025,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 96, reliability: 90 },
    { id: 'honda', name: 'Honda RBPT', power: 94, reliability: 88 },
    { id: 'ferrari', name: 'Ferrari', power: 95, reliability: 88 },
    { id: 'renault', name: 'Renault', power: 89, reliability: 84 },
  ],
  teams: [
    {
      id: 'mclaren', name: 'McLaren Formula 1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'mercedes', budgetM: 145, reputation: 90, juniorOf: null,
      staff: { technical: 93, operations: 92 }, car: [95, 94, 94, 94, 94, 90, 92],
      drivers: ['norris', 'piastri'], reserves: [],
    },
    {
      id: 'mercedes', name: 'Mercedes-AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 145, reputation: 92, juniorOf: null,
      staff: { technical: 92, operations: 90 }, car: [91, 91, 91, 91, 86, 87, 89],
      drivers: ['russell', 'antonelli'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Oracle Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'honda', budgetM: 145, reputation: 94, juniorOf: null,
      staff: { technical: 92, operations: 95 }, car: [91, 89, 91, 94, 87, 87, 89],
      drivers: ['verstappen', 'lawson'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari HP', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 145, reputation: 95, juniorOf: null,
      staff: { technical: 88, operations: 86 }, car: [89, 90, 89, 89, 85, 85, 87],
      drivers: ['leclerc', 'hamilton'], reserves: [],
    },
    {
      id: 'williams', name: 'Atlassian Williams Racing', shortName: 'Williams', colour: '#1868db',
      engineId: 'mercedes', budgetM: 145, reputation: 64, juniorOf: null,
      staff: { technical: 80, operations: 78 }, car: [85, 82, 85, 89, 81, 81, 83],
      drivers: ['albon', 'sainz'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Visa Cash App Racing Bulls F1 Team', shortName: 'Racing Bulls', colour: '#6692ff',
      engineId: 'honda', budgetM: 140, reputation: 60, juniorOf: 'red_bull',
      staff: { technical: 80, operations: 82 }, car: [85, 85, 85, 85, 81, 81, 83],
      drivers: ['tsunoda', 'hadjar'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Aston Martin Aramco F1 Team', shortName: 'Aston Martin', colour: '#229971',
      engineId: 'mercedes', budgetM: 145, reputation: 74, juniorOf: null,
      staff: { technical: 86, operations: 82 }, car: [82, 82, 82, 82, 78, 78, 80],
      drivers: ['alonso', 'stroll'], reserves: [],
    },
    {
      id: 'haas', name: 'MoneyGram Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 135, reputation: 52, juniorOf: null,
      staff: { technical: 76, operations: 78 }, car: [83, 83, 83, 83, 79, 79, 81],
      drivers: ['ocon', 'bearman'], reserves: ['hirakawa'],
    },
    {
      id: 'audi', name: 'Stake F1 Team Kick Sauber', shortName: 'Sauber', colour: '#52e252',
      engineId: 'ferrari', budgetM: 145, reputation: 58, juniorOf: null,
      staff: { technical: 78, operations: 76 }, car: [82, 82, 82, 82, 78, 78, 80],
      drivers: ['hulkenberg', 'bortoleto'], reserves: [],
    },
    {
      id: 'alpine', name: 'BWT Alpine F1 Team', shortName: 'Alpine', colour: '#0093cc',
      engineId: 'renault', budgetM: 145, reputation: 64, juniorOf: null,
      staff: { technical: 78, operations: 76 }, car: [80, 80, 80, 80, 76, 76, 78],
      drivers: ['gasly', 'doohan'], reserves: ['colapinto'],
    },
  ],
  calendar: [
    ['albert_park', 'Australian Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', true],
    ['suzuka', 'Japanese Grand Prix', false],
    ['bahrain', 'Bahrain Grand Prix', false],
    ['jeddah', 'Saudi Arabian Grand Prix', false],
    ['miami', 'Miami Grand Prix', true],
    ['imola', 'Emilia Romagna Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['spa', 'Belgian Grand Prix', true],
    ['hungaroring', 'Hungarian Grand Prix', false],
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
