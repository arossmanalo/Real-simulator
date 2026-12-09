import type { EngineSupplier } from '../../sim/types';

/** One team as it lined up for round 1 of a real season. */
export interface SeasonTeamData {
  /** Lineage id, shared by every name the team has raced under. */
  id: string;
  name: string;
  shortName: string;
  colour: string;
  engineId: string;
  budgetM: number;
  reputation: number;
  juniorOf: string | null;
  staff: { technical: number; operations: number };
  /** highSpeedDownforce, lowSpeedGrip, traction, dragEfficiency, tyreWear, reliability, pitCrew */
  car: [number, number, number, number, number, number, number];
  drivers: [string, string];
  reserves: string[];
}

export interface SeasonData {
  year: number;
  engines: EngineSupplier[];
  teams: SeasonTeamData[];
  /** [trackId, Grand Prix name, sprint weekend] in round order, as actually raced. */
  calendar: [string, string, boolean][];
}
