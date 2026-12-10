import { describe, expect, it } from 'vitest';
import { pickLogo } from './logoFiles';

const files = {
  '../../assets/logos/aston_martin-2014.png': 'force-india',
  '../../assets/logos/aston_martin-2019.svg': 'racing-point',
  '../../assets/logos/aston_martin-2021.svg': 'aston',
  '../../assets/logos/alpine.svg': 'alpine-any',
  '../../assets/logos/alpine-2016.svg': 'renault',
};

describe('pickLogo', () => {
  it('uses the newest dated file that has started', () => {
    expect(pickLogo(files, 'aston_martin', 2014)).toBe('force-india');
    expect(pickLogo(files, 'aston_martin', 2020)).toBe('racing-point');
    expect(pickLogo(files, 'aston_martin', 2035)).toBe('aston');
  });

  it('falls back to the plain file before the first dated one', () => {
    expect(pickLogo(files, 'alpine', 2014)).toBe('alpine-any');
    expect(pickLogo(files, 'alpine', 2017)).toBe('renault');
  });

  it('returns nothing for a team without files', () => {
    expect(pickLogo(files, 'haas', 2020)).toBeNull();
  });
});
