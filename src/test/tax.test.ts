import { describe, expect, it } from 'vitest';
import { annualTax, blindSpots, bonusSeparateTax, findBlindSpot } from '../domain/tax';

const yuan = (value: number) => Math.round(value * 100);

describe('income tax', () => {
  it('applies annual brackets at boundaries', () => {
    expect(annualTax(yuan(0))).toBe(0);
    expect(annualTax(yuan(36_000))).toBe(yuan(1_080));
    expect(annualTax(yuan(36_001))).toBe(yuan(1_080.1));
    expect(annualTax(yuan(144_000))).toBe(yuan(11_880));
    expect(annualTax(yuan(300_000))).toBe(yuan(43_080));
    expect(annualTax(yuan(420_000))).toBe(yuan(73_080));
    expect(annualTax(yuan(660_000))).toBe(yuan(145_080));
    expect(annualTax(yuan(960_000))).toBe(yuan(250_080));
  });

  it('calculates the year-end bonus separately with the monthly table', () => {
    expect(bonusSeparateTax(yuan(36_000))).toBe(yuan(1_080));
    expect(bonusSeparateTax(yuan(36_001))).toBe(yuan(3_390.1));
    expect(bonusSeparateTax(yuan(144_000))).toBe(yuan(14_190));
    expect(bonusSeparateTax(yuan(90_000))).toBe(yuan(8_790));
    expect(bonusSeparateTax(yuan(960_000))).toBe(yuan(328_840));
  });

  it('detects bonus blind spots', () => {
    expect(findBlindSpot(yuan(36_000))).toBeNull();
    const spot = findBlindSpot(yuan(36_001));
    expect(spot?.threshold).toBe(yuan(36_000));
    expect(spot?.upperBound).toBe(yuan(38_566.67));
    expect(blindSpots()).toHaveLength(6);
  });
});
