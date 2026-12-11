import { describe, expect, it } from 'vitest';
import { NAME_POOLS } from '../sim/names';
import { COUNTRIES, COUNTRY_OPTIONS, countryName, isCountryCode } from './countries';
import { DRIVER_PROFILES } from './drivers';

describe('countries', () => {
  it('names every nationality a real or generated driver can have', () => {
    const codes = new Set([...DRIVER_PROFILES.map((p) => p.nationality), ...Object.keys(NAME_POOLS)]);
    expect([...codes].filter((code) => !isCountryCode(code))).toEqual([]);
  });

  it('lists each country once, sorted by name', () => {
    const names = COUNTRY_OPTIONS.map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(new Set(names).size).toBe(Object.keys(COUNTRIES).length);
    expect(Object.keys(COUNTRIES).every((code) => /^[A-Z]{3}$/.test(code))).toBe(true);
  });

  it('shows an unknown code as itself', () => {
    expect(countryName('GER')).toBe('Germany');
    expect(countryName('XYZ')).toBe('XYZ');
  });
});
