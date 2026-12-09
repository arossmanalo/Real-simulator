import type { SeasonData } from './types';

/**
 * 2017: entries, engines and calendar from the 2017 season page. Manor are
 * gone; Toro Rosso switch to Renault and Sauber run year-old Ferrari engines.
 * Line-ups are the full-time pairs: Giovinazzi stood in for Wehrlein at
 * rounds 1-2. Car ratings follow the final constructors' order: Mercedes,
 * Ferrari, Red Bull, Force India, Williams, Renault, Toro Rosso, Haas,
 * McLaren, Sauber.
 */
export const season2017: SeasonData = {
  year: 2017,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 97, reliability: 90 },
    { id: 'ferrari', name: 'Ferrari', power: 95, reliability: 86 },
    { id: 'renault', name: 'Renault', power: 88, reliability: 72 },
    { id: 'honda', name: 'Honda', power: 78, reliability: 56 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 300, reputation: 90, juniorOf: null,
      staff: { technical: 93, operations: 90 }, car: [94, 90, 92, 92, 88, 88, 90],
      drivers: ['hamilton', 'bottas'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 330, reputation: 95, juniorOf: null,
      staff: { technical: 88, operations: 84 }, car: [91, 93, 91, 91, 89, 87, 89],
      drivers: ['vettel', 'raikkonen'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'renault', budgetM: 280, reputation: 90, juniorOf: null,
      staff: { technical: 92, operations: 92 }, car: [91, 92, 89, 85, 85, 85, 87],
      drivers: ['ricciardo', 'verstappen'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Sahara Force India F1 Team', shortName: 'Force India', colour: '#f596c8',
      engineId: 'mercedes', budgetM: 115, reputation: 62, juniorOf: null,
      staff: { technical: 80, operations: 82 }, car: [83, 83, 83, 83, 82, 79, 81],
      drivers: ['perez', 'ocon'], reserves: [],
    },
    {
      id: 'williams', name: 'Williams Martini Racing', shortName: 'Williams', colour: '#00a3e0',
      engineId: 'mercedes', budgetM: 130, reputation: 68, juniorOf: null,
      staff: { technical: 76, operations: 74 }, car: [81, 77, 81, 86, 77, 77, 79],
      drivers: ['massa', 'stroll'], reserves: ['di_resta'],
    },
    {
      id: 'alpine', name: 'Renault Sport Formula One Team', shortName: 'Renault', colour: '#fff500',
      engineId: 'renault', budgetM: 190, reputation: 66, juniorOf: null,
      staff: { technical: 78, operations: 74 }, car: [81, 81, 81, 81, 77, 77, 79],
      drivers: ['hulkenberg', 'palmer'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Scuderia Toro Rosso', shortName: 'Toro Rosso', colour: '#5b7fb0',
      engineId: 'renault', budgetM: 120, reputation: 56, juniorOf: 'red_bull',
      staff: { technical: 76, operations: 76 }, car: [80, 82, 80, 80, 76, 76, 78],
      drivers: ['kvyat', 'sainz'], reserves: ['gasly'],
    },
    {
      id: 'haas', name: 'Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 120, reputation: 48, juniorOf: null,
      staff: { technical: 72, operations: 72 }, car: [79, 79, 79, 79, 75, 75, 77],
      drivers: ['grosjean', 'magnussen'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren Honda Formula 1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'honda', budgetM: 230, reputation: 80, juniorOf: null,
      staff: { technical: 84, operations: 84 }, car: [83, 83, 81, 81, 77, 71, 79],
      drivers: ['alonso', 'vandoorne'], reserves: [],
    },
    {
      id: 'audi', name: 'Sauber F1 Team', shortName: 'Sauber', colour: '#006eff',
      engineId: 'ferrari', budgetM: 90, reputation: 48, juniorOf: null,
      staff: { technical: 68, operations: 70 }, car: [75, 75, 75, 75, 71, 71, 73],
      drivers: ['ericsson', 'wehrlein'], reserves: ['giovinazzi'],
    },
  ],
  calendar: [
    ['albert_park', 'Australian Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', false],
    ['bahrain', 'Bahrain Grand Prix', false],
    ['sochi', 'Russian Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['baku', 'Azerbaijan Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['spa', 'Belgian Grand Prix', false],
    ['monza', 'Italian Grand Prix', false],
    ['marina_bay', 'Singapore Grand Prix', false],
    ['sepang', 'Malaysian Grand Prix', false],
    ['suzuka', 'Japanese Grand Prix', false],
    ['cota', 'United States Grand Prix', false],
    ['mexico', 'Mexican Grand Prix', false],
    ['interlagos', 'Brazilian Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
