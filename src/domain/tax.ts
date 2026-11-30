import { mulRate, roundHalfUp } from './money';
import type { Bp, Cents } from './types';

export interface AnnualBracket {
  upTo: Cents;
  rateBp: Bp;
  quickDeduction: Cents;
}

export interface BonusBracket {
  upTo: Cents;
  rateBp: Bp;
  quickDeduction: Cents;
  threshold: Cents;
}

const yuan = (value: number): Cents => Math.round(value * 100);

export const ANNUAL_BRACKETS: AnnualBracket[] = [
  { upTo: yuan(36_000), rateBp: 300, quickDeduction: yuan(0) },
  { upTo: yuan(144_000), rateBp: 1_000, quickDeduction: yuan(2_520) },
  { upTo: yuan(300_000), rateBp: 2_000, quickDeduction: yuan(16_920) },
  { upTo: yuan(420_000), rateBp: 2_500, quickDeduction: yuan(31_920) },
  { upTo: yuan(660_000), rateBp: 3_000, quickDeduction: yuan(52_920) },
  { upTo: yuan(960_000), rateBp: 3_500, quickDeduction: yuan(85_920) },
  { upTo: Number.POSITIVE_INFINITY, rateBp: 4_500, quickDeduction: yuan(181_920) },
];

export const BONUS_BRACKETS: BonusBracket[] = [
  { upTo: yuan(36_000), rateBp: 300, quickDeduction: yuan(0), threshold: yuan(36_000) },
  { upTo: yuan(144_000), rateBp: 1_000, quickDeduction: yuan(210), threshold: yuan(144_000) },
  { upTo: yuan(300_000), rateBp: 2_000, quickDeduction: yuan(1_410), threshold: yuan(300_000) },
  { upTo: yuan(420_000), rateBp: 2_500, quickDeduction: yuan(2_660), threshold: yuan(420_000) },
  { upTo: yuan(660_000), rateBp: 3_000, quickDeduction: yuan(4_410), threshold: yuan(660_000) },
  { upTo: yuan(960_000), rateBp: 3_500, quickDeduction: yuan(7_160), threshold: yuan(960_000) },
  { upTo: Number.POSITIVE_INFINITY, rateBp: 4_500, quickDeduction: yuan(15_160), threshold: yuan(960_000) },
];

export const BONUS_THRESHOLDS: Cents[] = BONUS_BRACKETS.slice(0, -1).map((bracket) => bracket.threshold);

export function annualTax(taxableCents: Cents): Cents {
  if (taxableCents <= 0) return 0;
  const bracket = ANNUAL_BRACKETS.find((item) => taxableCents <= item.upTo) ?? ANNUAL_BRACKETS[ANNUAL_BRACKETS.length - 1];
  return roundHalfUp(
    taxableCents * bracket.rateBp - bracket.quickDeduction * 10000,
    10000,
  );
}

export function annualBracketFor(taxableCents: Cents): AnnualBracket {
  return ANNUAL_BRACKETS.find((item) => taxableCents <= item.upTo) ?? ANNUAL_BRACKETS[ANNUAL_BRACKETS.length - 1];
}

export function bonusSeparateTax(bonusCents: Cents): Cents {
  if (bonusCents <= 0) return 0;
  const monthlyEquivalent = bonusCents / 12;
  const bracket = BONUS_BRACKETS.find((item) => monthlyEquivalent <= item.threshold / 12) ?? BONUS_BRACKETS[BONUS_BRACKETS.length - 1];
  return roundHalfUp(
    bonusCents * bracket.rateBp - bracket.quickDeduction * 10000,
    10000,
  );
}

export function bonusSeparateAvailable(year: number): boolean {
  return year <= 2027;
}

export interface BlindSpot {
  threshold: Cents;
  upperBound: Cents;
  taxAtThreshold: Cents;
  netAtThreshold: Cents;
}

/**
 * Blind spots: bonus just above a bracket threshold can produce less net cash.
 * Upper bound is where net cash recovers to the net at the threshold.
 */
export function blindSpots(): BlindSpot[] {
  return BONUS_THRESHOLDS.map((threshold, index) => {
    const current = BONUS_BRACKETS[index];
    const next = BONUS_BRACKETS[index + 1];
    if (!next) {
      return { threshold, upperBound: threshold, taxAtThreshold: 0, netAtThreshold: 0 };
    }
    const taxAtThreshold = roundHalfUp(
      threshold * current.rateBp - current.quickDeduction * 10000,
      10000,
    );
    const netAtThreshold = threshold - taxAtThreshold;
    const upperBound = roundHalfUp(
      (threshold - taxAtThreshold - next.quickDeduction) * 10000,
      Math.max(1, 10000 - next.rateBp),
    );
    return { threshold, upperBound, taxAtThreshold, netAtThreshold };
  });
}

export function findBlindSpot(bonusCents: Cents): BlindSpot | null {
  if (bonusCents <= 0) return null;
  for (const spot of blindSpots()) {
    if (bonusCents > spot.threshold && bonusCents < spot.upperBound) return spot;
  }
  return null;
}

/** Tax-saving result of moving a bonus to the threshold or to the upper bound. */
export function blindSpotOptions(bonusCents: Cents): {
  spot: BlindSpot;
  atThresholdNet: Cents;
  atUpperNet: Cents;
} | null {
  const spot = findBlindSpot(bonusCents);
  if (!spot) return null;
  const atThresholdTax = bonusSeparateTax(spot.threshold);
  const atUpperTax = bonusSeparateTax(spot.upperBound);
  return {
    spot,
    atThresholdNet: spot.threshold - atThresholdTax,
    atUpperNet: spot.upperBound - atUpperTax,
  };
}

/** Effective tax rate in basis points, guarded for zero income. */
export function effectiveRateBp(tax: Cents, gross: Cents): Bp {
  if (gross <= 0) return 0;
  return roundHalfUp(tax * 10000, gross);
}

/** Expose a helper for tests and for tax table display. */
export function annualTaxWithRate(taxableCents: Cents): { tax: Cents; rateBp: Bp } {
  const bracket = annualBracketFor(taxableCents);
  return { tax: annualTax(taxableCents), rateBp: bracket.rateBp };
}

export { mulRate };
