import type { SeasonData } from './types';

/**
 * 2019: entries, engines and calendar from the 2019 season page. Red Bull
 * switch to Honda; Sauber race as Alfa Romeo; Force India become Racing
 * Point. Car ratings follow the final constructors' order: Mercedes,
 * Ferrari, Red Bull, McLaren, Renault, Toro Rosso, Racing Point, Alfa Romeo,
 * Haas, Williams.
 */
export const season2019: SeasonData = {
  year: 2019,
  engines: [
    { id: 'mercedes', name: 'Mercedes', power: 97, reliability: 91 },
    { id: 'ferrari', name: 'Ferrari', power: 98, reliability: 86 },
    { id: 'honda', name: 'Honda', power: 93, reliability: 84 },
    { id: 'renault', name: 'Renault', power: 90, reliability: 78 },
  ],
  teams: [
    {
      id: 'mercedes', name: 'Mercedes AMG Petronas Motorsport', shortName: 'Mercedes', colour: '#00a19c',
      engineId: 'mercedes', budgetM: 300, reputation: 94, juniorOf: null,
      staff: { technical: 94, operations: 90 }, car: [92, 93, 92, 92, 88, 88, 90],
      drivers: ['hamilton', 'bottas'], reserves: [],
    },
    {
      id: 'ferrari', name: 'Scuderia Ferrari', shortName: 'Ferrari', colour: '#dc0000',
      engineId: 'ferrari', budgetM: 330, reputation: 95, juniorOf: null,
      staff: { technical: 88, operations: 84 }, car: [90, 87, 90, 94, 86, 86, 88],
      drivers: ['vettel', 'leclerc'], reserves: [],
    },
    {
      id: 'red_bull', name: 'Aston Martin Red Bull Racing', shortName: 'Red Bull', colour: '#3671c6',
      engineId: 'honda', budgetM: 280, reputation: 90, juniorOf: null,
      staff: { technical: 92, operations: 94 }, car: [92, 93, 90, 88, 86, 86, 88],
      drivers: ['verstappen', 'gasly'], reserves: [],
    },
    {
      id: 'mclaren', name: 'McLaren F1 Team', shortName: 'McLaren', colour: '#ff8000',
      engineId: 'renault', budgetM: 200, reputation: 78, juniorOf: null,
      staff: { technical: 82, operations: 84 }, car: [85, 85, 85, 85, 81, 81, 83],
      drivers: ['sainz', 'norris'], reserves: [],
    },
    {
      id: 'alpine', name: 'Renault F1 Team', shortName: 'Renault', colour: '#fff500',
      engineId: 'renault', budgetM: 200, reputation: 66, juniorOf: null,
      staff: { technical: 80, operations: 76 }, car: [82, 82, 82, 84, 78, 78, 80],
      drivers: ['ricciardo', 'hulkenberg'], reserves: [],
    },
    {
      id: 'racing_bulls', name: 'Red Bull Toro Rosso Honda', shortName: 'Toro Rosso', colour: '#5b7fb0',
      engineId: 'honda', budgetM: 120, reputation: 56, juniorOf: 'red_bull',
      staff: { technical: 78, operations: 78 }, car: [83, 83, 83, 83, 79, 79, 81],
      drivers: ['kvyat', 'albon'], reserves: [],
    },
    {
      id: 'aston_martin', name: 'SportPesa Racing Point F1 Team', shortName: 'Racing Point', colour: '#f596c8',
      engineId: 'mercedes', budgetM: 120, reputation: 62, juniorOf: null,
      staff: { technical: 80, operations: 82 }, car: [82, 82, 82, 82, 81, 78, 80],
      drivers: ['perez', 'stroll'], reserves: [],
    },
    {
      id: 'audi', name: 'Alfa Romeo Racing', shortName: 'Alfa Romeo', colour: '#900000',
      engineId: 'ferrari', budgetM: 120, reputation: 55, juniorOf: null,
      staff: { technical: 76, operations: 74 }, car: [81, 81, 81, 81, 77, 77, 79],
      drivers: ['raikkonen', 'giovinazzi'], reserves: [],
    },
    {
      id: 'haas', name: 'Haas F1 Team', shortName: 'Haas', colour: '#b6babd',
      engineId: 'ferrari', budgetM: 130, reputation: 52, juniorOf: null,
      staff: { technical: 76, operations: 72 }, car: [81, 81, 81, 81, 72, 77, 79],
      drivers: ['grosjean', 'magnussen'], reserves: [],
    },
    {
      id: 'williams', name: 'ROKiT Williams Racing', shortName: 'Williams', colour: '#00a3e0',
      engineId: 'mercedes', budgetM: 120, reputation: 60, juniorOf: null,
      staff: { technical: 66, operations: 70 }, car: [71, 74, 74, 74, 70, 70, 72],
      drivers: ['russell', 'kubica'], reserves: [],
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
    ['mexico', 'Mexican Grand Prix', false],
    ['cota', 'United States Grand Prix', false],
    ['interlagos', 'Brazilian Grand Prix', false],
    ['yas_marina', 'Abu Dhabi Grand Prix', false],
  ],
};
