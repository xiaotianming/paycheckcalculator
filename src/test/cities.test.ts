import { describe, expect, it } from 'vitest';
import { CITY_DATA, DEFAULT_CITY_ID, getCityById } from '../data/cities';
import { validateCityData } from '../domain/validation';

describe('city data', () => {
  it('has 20 unique cities including Changsha', () => {
    expect(CITY_DATA.cities).toHaveLength(20);
    expect(new Set(CITY_DATA.cities.map((city) => city.id)).size).toBe(20);
    expect(CITY_DATA.cities.some((city) => city.id === 'changsha')).toBe(true);
    expect(getCityById('changsha').name).toBe('长沙');
    expect(DEFAULT_CITY_ID).toBe('changsha');
  });

  it('passes schema validation', () => {
    expect(validateCityData(CITY_DATA)).toEqual([]);
  });
});

describe('city overrides', () => {
  it('deep merges nested medical tier patches', async () => {
    const { mergeCityOverrides } = await import('../domain/contributions');
    const merged = mergeCityOverrides(
      { medicalTiers: { tier1: { personalBp: 210 } } },
      { medicalTiers: { tier1: { companyBp: 900 } } },
    );
    expect(merged.medicalTiers?.tier1?.personalBp).toBe(210);
    expect(merged.medicalTiers?.tier1?.companyBp).toBe(900);
  });
});
