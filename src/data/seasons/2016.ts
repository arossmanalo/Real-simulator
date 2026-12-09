import type { SeasonData } from './types';

/**
 * 2016: entries, engines and calendar from the 2016 season page. Haas joins;
 * Lotus becomes Renault; Manor switches to Mercedes power. Red Bull run
 * TAG Heuer-badged Renault engines. Car ratings follow the final constructors
 * order: Mercedes, Red Bull, Ferrari, Force India, Williams, McLaren, Toro
 * Rosso, Haas, Renault, Sauber, Manor.
 */
export const season2016: SeasonData = {
  year: 2016,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 97, reliability: 90 },
    { id: 'ferrari', name: 'Ferrari', power: 92, reliability: 86 },
    { id: 'renault', name: 'Renault', power: 88, reliability: 78 },
    { id: 'honda', name: 'Honda', power: 83, reliability: 72 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes AMG Petronas F1 Team', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 300, reputation: 88, juniorOf: null,
      staff: { technical: 93, operations: 90 }, car: [92, 92, 92, 92, 88, 88, 90],
      drivers: ['hamilton', 'rosberg'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'renault', budgetM: 290, reputation: 90, juniorOf: null,
      staff: { technical: 93, operations: 92 }, car: [94, 94, 91, 87, 87, 87, 89],
      drivers: ['ricciardo', 'kvyat'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 330, reputation: 95, juniorOf: null,
      staff: { technical: 85, operations: 84 }, car: [87, 87, 87, 87, 83, 83, 85],
      drivers: ['vettel', 'raikkonen'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'Sahara Force India F1 Team', shortName: 'Force India', colour: '#f28c28',
      engineId: 'mercedes', budgetM: 115, reputation: 62, juniorOf: null,
      staff: { technical: 80, operations: 82 }, car: [84, 84, 84, 84, 84, 80, 82],
      drivers: ['perez', 'hulkenberg'], reserves: [],
    },
    {
      id: 'williams', name: 'Williams Martini Racing', shortName: 'Williams', colour: '#00a3e0',
      engineId: 'mercedes', budgetM: 140, reputation: 72, juniorOf: null,
      staff: { technical: 78, operations: 74 }, car: [83, 79, 83, 89, 79, 79, 81],
      drivers: ['massa', 'bottas'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren Honda Formula 1 Team', shortName: 'McLaren', colour: '#b4b8bc',
      engineId: 'honda', budgetM: 240, reputation: 82, juniorOf: null,
      staff: { technical: 84, operations: 84 }, car: [86, 84, 84, 84, 80, 77, 82],
      drivers: ['alonso', 'button'], reserves: ['vandoorne'],
    },
    {
      id: 'racing_bulls', name: 'Scuderia Toro Rosso', shortName: 'Toro Rosso', colour: '#5b7fb0',
      engineId: 'ferrari', budgetM: 120, reputation: 56, juniorOf: 'red_bull',
      staff: { technical: 78, operations: 76 }, car: [81, 83, 81, 81, 77, 77, 79],
      drivers: ['verstappen', 'sainz'], reserves: [],
    },
    {
      id: 'haas', name: 'Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 120, reputation: 45, juniorOf: null,
      staff: { technical: 72, operations: 72 }, car: [79, 79, 79, 79, 75, 75, 77],
      drivers: ['grosjean', 'gutierrez'], reserves: [],
    },
    {
      id: 'alpine', name: 'Renault Sport Formula One Team', shortName: 'Renault', colour: '#fff500',
      engineId: 'renault', budgetM: 180, reputation: 62, juniorOf: null,
      staff: { technical: 72, operations: 72 }, car: [77, 77, 77, 77, 73, 73, 75],
      drivers: ['magnussen', 'palmer'], reserves: ['ocon'],
    },
    {
      id: 'audi', name: 'Sauber F1 Team', shortName: 'Sauber', colour: '#006eff',
      engineId: 'ferrari', budgetM: 90, reputation: 50, juniorOf: null,
      staff: { technical: 68, operations: 70 }, car: [76, 76, 76, 76, 72, 72, 74],
      drivers: ['ericsson', 'nasr'], reserves: [],
    },
    {
      id: 'manor', name: 'Manor Racing MRT', shortName: 'Manor', colour: '#9c1c2e',
      engineId: 'mercedes', budgetM: 70, reputation: 34, juniorOf: null,
      staff: { technical: 64, operations: 66 }, car: [73, 73, 73, 73, 69, 69, 71],
      drivers: ['wehrlein', 'haryanto'], reserves: [],
    },
  ],
  calendar: [
    ['albert_park', 'Australian Grand Prix', false],
    ['bahrain', 'Bahrain Grand Prix', false],
    ['shanghai', 'Chinese Grand Prix', false],
    ['sochi', 'Russian Grand Prix', false],
    ['barcelona', 'Spanish Grand Prix', false],
    ['monaco', 'Monaco Grand Prix', false],
    ['montreal', 'Canadian Grand Prix', false],
    ['baku', 'European Grand Prix', false],
    ['red_bull_ring', 'Austrian Grand Prix', false],
    ['silverstone', 'British Grand Prix', false],
    ['hungaroring', 'Hungarian Grand Prix', false],
    ['hockenheim', 'German Grand Prix', false],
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
