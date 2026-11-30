import { describe, expect, it } from 'vitest';
import { formatBp, mulRate, parsePercentToBp, parseYuanToCents, roundHalfUp } from '../domain/money';

describe('money helpers', () => {
  it('parses yuan strings without floating point drift', () => {
    expect(parseYuanToCents('12,345.67')).toBe(1_234_567);
    expect(parseYuanToCents('0.005')).toBe(1);
    expect(parseYuanToCents('0.004')).toBe(0);
    expect(parseYuanToCents('20000')).toBe(2_000_000);
    expect(parseYuanToCents('')).toBeNull();
    expect(parseYuanToCents('abc')).toBeNull();
  });

  it('parses percentages to basis points', () => {
    expect(parsePercentToBp('8')).toBe(800);
    expect(parsePercentToBp('0.5')).toBe(50);
    expect(parsePercentToBp('12.5')).toBe(1250);
    expect(formatBp(1250)).toBe('12.5%');
  });

  it('rounds half up and multiplies rates in cents', () => {
    expect(roundHalfUp(1, 2)).toBe(1);
    expect(roundHalfUp(0, 2)).toBe(0);
    expect(mulRate(2_000_000, 800)).toBe(160_000);
    expect(mulRate(1, 5000)).toBe(1);
  });
});
