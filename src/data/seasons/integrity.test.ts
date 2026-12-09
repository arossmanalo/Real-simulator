import { describe, expect, it } from 'vitest';
import { ageInSeason } from '../../sim/ratings';
import { PROFILES_BY_ID, DRIVER_PROFILES } from '../drivers';
import { TRACKS } from '../tracks';
import { REAL_SPRINT_COUNTS, SEASONS } from './index';

describe('driver catalogue', () => {
  it('has unique ids and timing codes', () => {
    const ids = DRIVER_PROFILES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const codes = DRIVER_PROFILES.map((p) => p.code);
    const duplicates = codes.filter((c, i) => codes.indexOf(c) !== i);
    expect(duplicates).toEqual([]);
  });

  it('has valid birth dates and ratings', () => {
    for (const p of DRIVER_PROFILES) {
      expect(p.birthDate, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const value of p.peak) {
        expect(value, p.id).toBeGreaterThanOrEqual(1);
        expect(value, p.id).toBeLessThanOrEqual(99);
      }
    }
  });
});

for (const season of Object.values(SEASONS)) {
  describe(`season ${season.year}`, () => {
    it('gives every team two known race drivers and no driver two seats', () => {
      const seen = new Set<string>();
      for (const team of season.teams) {
        expect(team.drivers).toHaveLength(2);
        for (const id of [...team.drivers, ...team.reserves]) {
          expect(PROFILES_BY_ID[id], `${team.id}: unknown driver ${id}`).toBeDefined();
          expect(seen.has(id), `${id} appears twice`).toBe(false);
          seen.add(id);
        }
      }
    });

    it('uses known engines and unique team ids', () => {
      const engineIds = new Set(season.engines.map((e) => e.id));
      for (const team of season.teams) {
        expect(engineIds.has(team.engineId), `${team.id} engine ${team.engineId}`).toBe(true);
      }
      const teamIds = season.teams.map((t) => t.id);
      expect(new Set(teamIds).size).toBe(teamIds.length);
    });

    it('points junior teams at a team on the grid', () => {
      const teamIds = new Set(season.teams.map((t) => t.id));
      for (const team of season.teams) {
        if (team.juniorOf) expect(teamIds.has(team.juniorOf)).toBe(true);
      }
    });

    it('races only on known tracks, with the real number of sprints', () => {
      for (const [trackId] of season.calendar) {
        expect(TRACKS[trackId], `unknown track ${trackId}`).toBeDefined();
      }
      const sprints = season.calendar.filter(([, , sprint]) => sprint).length;
      expect(sprints).toBe(REAL_SPRINT_COUNTS[season.year] ?? 0);
    });

    it('has race drivers of a plausible age at round 1', () => {
      for (const team of season.teams) {
        for (const id of team.drivers) {
          const profile = PROFILES_BY_ID[id];
          if (!profile) continue;
          const age = ageInSeason(profile, season.year);
          expect(age, id).toBeGreaterThanOrEqual(17);
          expect(age, id).toBeLessThanOrEqual(45);
        }
      }
    });
  });
}
