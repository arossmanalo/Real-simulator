import { describe, expect, it } from 'vitest';
import { flagUrl } from '../ui/components/Flag';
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

  it('has a flag image for every country', () => {
    expect(Object.keys(COUNTRIES).filter((code) => !flagUrl(code))).toEqual([]);
    expect(flagUrl('XYZ')).toBeUndefined();
    const isos = Object.values(COUNTRIES).map((c) => c.iso);
    expect(new Set(isos).size).toBe(isos.length);
  });

  it('shows an unknown code as itself', () => {
    expect(countryName('GER')).toBe('Germany');
    expect(countryName('XYZ')).toBe('XYZ');
  });
});
