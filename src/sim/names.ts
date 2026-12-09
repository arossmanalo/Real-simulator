import type { Rng } from './rng';

/** Name pools for generated drivers, by nationality code. Weight = how often that country produces F1 talent. */
interface NamePool {
  weight: number;
  first: string[];
  last: string[];
}

export const NAME_POOLS: Record<string, NamePool> = {
  GBR: { weight: 10, first: ['Oliver', 'Harry', 'Jack', 'Thomas', 'James', 'Callum', 'Ethan', 'Freddie', 'Archie', 'Joseph'], last: ['Walker', 'Bennett', 'Hughes', 'Foster', 'Marsh', 'Lawrence', 'Pritchard', 'Holloway', 'Ashby', 'Kendrick'] },
  ITA: { weight: 7, first: ['Matteo', 'Lorenzo', 'Gabriele', 'Riccardo', 'Tommaso', 'Alessio', 'Davide', 'Edoardo'], last: ['Ferraro', 'Colombo', 'Rinaldi', 'Galli', 'Marchetti', 'Bellucci', 'Fontana', 'Moretti'] },
  FRA: { weight: 7, first: ['Hugo', 'Louis', 'Arthur', 'Théo', 'Raphaël', 'Mathis', 'Nolan', 'Bastien'], last: ['Lefèvre', 'Moreau', 'Garnier', 'Chevalier', 'Roussel', 'Fontaine', 'Mercier', 'Delorme'] },
  GER: { weight: 6, first: ['Lukas', 'Felix', 'Jonas', 'Maximilian', 'Leon', 'Niklas', 'Tim', 'Moritz'], last: ['Becker', 'Hartmann', 'Krüger', 'Brandt', 'Vogel', 'Lindner', 'Hofmann', 'Seidel'] },
  ESP: { weight: 5, first: ['Pablo', 'Álvaro', 'Hugo', 'Javier', 'Mateo', 'Diego', 'Iker', 'Marcos'], last: ['Navarro', 'Ortega', 'Serrano', 'Molina', 'Castillo', 'Romero', 'Vidal', 'Iglesias'] },
  NED: { weight: 4, first: ['Daan', 'Sem', 'Thijs', 'Lars', 'Niels', 'Bram', 'Jesse', 'Ruben'], last: ['de Jong', 'Visser', 'Bakker', 'van Dijk', 'Mulder', 'Smit', 'Kuiper', 'van Leeuwen'] },
  BRA: { weight: 5, first: ['Enzo', 'Gustavo', 'Rafael', 'Lucas', 'Vinícius', 'Thiago', 'Caio', 'Bruno'], last: ['Almeida', 'Carvalho', 'Ribeiro', 'Barbosa', 'Moura', 'Teixeira', 'Pacheco', 'Lacerda'] },
  USA: { weight: 4, first: ['Tyler', 'Jake', 'Connor', 'Austin', 'Colton', 'Brady', 'Hunter', 'Mason'], last: ['Harper', 'Reynolds', 'Coleman', 'Brooks', 'Sullivan', 'Wheeler', 'Garrison', 'Dalton'] },
  JPN: { weight: 3, first: ['Haruto', 'Sota', 'Ren', 'Yuto', 'Kaito', 'Riku', 'Daiki', 'Takumi'], last: ['Sato', 'Nakamura', 'Fujita', 'Morimoto', 'Kondo', 'Ishikawa', 'Hayashi', 'Okada'] },
  AUS: { weight: 3, first: ['Cooper', 'Lachlan', 'Riley', 'Hamish', 'Flynn', 'Zac', 'Bailey', 'Mitchell'], last: ['McAllister', 'Henderson', 'Doyle', 'Fraser', 'Gallagher', 'Whitfield', 'Harland', 'Bryce'] },
  MEX: { weight: 2, first: ['Santiago', 'Emiliano', 'Rodrigo', 'Andrés', 'Sebastián', 'Leonardo'], last: ['Gutiérrez', 'Hernández', 'Salinas', 'Villarreal', 'Cárdenas', 'Treviño'] },
  CHN: { weight: 2, first: ['Hao', 'Yifan', 'Zihan', 'Junjie', 'Ruoxi', 'Tianyu'], last: ['Wang', 'Li', 'Chen', 'Zhang', 'Liu', 'Huang'] },
  DEN: { weight: 2, first: ['Mads', 'Oscar', 'Magnus', 'Emil', 'Frederik', 'Anton'], last: ['Jensen', 'Nielsen', 'Holm', 'Lund', 'Kjær', 'Dahl'] },
  FIN: { weight: 2, first: ['Eetu', 'Aleksi', 'Onni', 'Juho', 'Veeti', 'Niko'], last: ['Virtanen', 'Mäkinen', 'Korhonen', 'Heikkinen', 'Salo', 'Laine'] },
  ARG: { weight: 2, first: ['Tomás', 'Joaquín', 'Facundo', 'Bautista', 'Nicolás', 'Agustín'], last: ['Pereyra', 'Sosa', 'Medina', 'Benítez', 'Acosta', 'Quiroga'] },
  CAN: { weight: 2, first: ['Liam', 'Noah', 'Owen', 'Logan', 'Nathan', 'Tristan'], last: ['Tremblay', 'Gagnon', 'Bouchard', 'MacLeod', 'Fortin', 'Campbell'] },
  BEL: { weight: 2, first: ['Arne', 'Wout', 'Jules', 'Milan', 'Victor', 'Robbe'], last: ['Peeters', 'Janssens', 'Maes', 'Claes', 'Wouters', 'Dubois'] },
  SWE: { weight: 1, first: ['Elias', 'Hugo', 'Axel', 'Viktor', 'Isak', 'Ludvig'], last: ['Lindqvist', 'Bergström', 'Sandberg', 'Ekström', 'Nyberg', 'Holmgren'] },
  POL: { weight: 1, first: ['Jakub', 'Kacper', 'Szymon', 'Filip', 'Mikołaj'], last: ['Nowak', 'Wiśniewski', 'Kowalczyk', 'Zieliński', 'Kamiński'] },
  NZL: { weight: 1, first: ['Finn', 'Hunter', 'Nico', 'Jett', 'Blake'], last: ['Ruddock', 'Templeton', 'Ngata', 'Whitmore', 'Ashworth'] },
  IND: { weight: 1, first: ['Arjun', 'Kush', 'Rohan', 'Vihaan', 'Aditya'], last: ['Mehta', 'Kapoor', 'Iyer', 'Rao', 'Malhotra'] },
};

export interface GeneratedName {
  firstName: string;
  lastName: string;
  nationality: string;
}

export function randomName(rng: Rng): GeneratedName {
  const nationality = rng.weighted(Object.keys(NAME_POOLS), (code) => NAME_POOLS[code]?.weight ?? 0);
  const pool = NAME_POOLS[nationality];
  if (!pool) throw new Error(`Missing name pool for ${nationality}`);
  return { firstName: rng.pick(pool.first), lastName: rng.pick(pool.last), nationality };
}

/** Three-letter timing code from a surname, made unique against codes already in use. */
export function makeCode(lastName: string, used: Set<string>): string {
  const letters = lastName
    .normalize('NFD')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase();
  const padded = (letters + 'XXX').slice(0, 3);
  if (!used.has(padded)) return padded;
  for (let i = 3; i < letters.length; i++) {
    const candidate = padded.slice(0, 2) + letters[i];
    if (!used.has(candidate)) return candidate;
  }
  for (let c = 65; c <= 90; c++) {
    const candidate = padded.slice(0, 2) + String.fromCharCode(c);
    if (!used.has(candidate)) return candidate;
  }
  return padded;
}
