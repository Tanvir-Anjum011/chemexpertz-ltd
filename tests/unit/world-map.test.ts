import { describe, expect, it } from 'vitest';
import { company } from '../../src/config/company';
import { DHAKA, MAP_HEIGHT, MAP_WIDTH, project, routeTo } from '../../src/lib/world-map';

describe('world map', () => {
  it('has a route inside the map for every country in the company details', () => {
    for (const country of company.countries) {
      const { end, path } = routeTo(country);
      expect(end.x, country).toBeGreaterThan(0);
      expect(end.x, country).toBeLessThan(MAP_WIDTH);
      expect(end.y, country).toBeGreaterThan(0);
      expect(end.y, country).toBeLessThan(MAP_HEIGHT);
      expect(path).not.toContain('NaN');
    }
  });

  it('puts places on the correct side of Dhaka', () => {
    const dhaka = project(DHAKA);
    expect(routeTo('Japan').end.x).toBeGreaterThan(dhaka.x);
    expect(routeTo('Spain').end.x).toBeLessThan(dhaka.x);
    expect(routeTo('Singapore').end.y).toBeGreaterThan(dhaka.y);
    expect(routeTo('Canada').end.y).toBeLessThan(dhaka.y);
  });

  it('says what to do when a country is unknown', () => {
    expect(() => routeTo('Atlantis')).toThrow('Add the capital of Atlantis');
  });
});
