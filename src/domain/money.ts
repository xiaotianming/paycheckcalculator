import type { Bp, Cents } from './types';

/** Round a non-negative rational numerator / denominator to the nearest integer. */
export function roundHalfUp(numerator: number, denominator = 10000): number {
  if (denominator <= 0) throw new Error('denominator must be positive');
  if (numerator <= 0) return 0;
  return Math.floor((numerator + denominator / 2) / denominator);
}

/** Multiply an amount in cents by a basis-point rate, rounded to cents. */
export function mulRate(amountCents: Cents, bp: Bp): Cents {
  return roundHalfUp(amountCents * bp, 10000);
}

/**
 * Parse a yuan string such as "12,345.67" or "12345" into integer cents.
 * Deliberately avoids parseFloat so half-cent boundaries are deterministic.
 */
export function parseYuanToCents(raw: string): number | null {
  const cleaned = raw
    .replace(/[,\s¥￥]/g, '')
    .replace(/^\+/, '')
    .trim();
  if (cleaned === '' || cleaned === '.' || cleaned === '-') return null;
  if (!/^\d*(\.\d*)?$/.test(cleaned)) return null;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  const intValue = intPart === '' ? 0 : Number(intPart);
  if (!Number.isSafeInteger(intValue)) return null;
  const decimals = (decPart + '000').slice(0, 3);
  let cents = intValue * 100 + Number(decimals.slice(0, 2));
  if (Number(decimals[2] ?? '0') >= 5) cents += 1;
  return Number.isSafeInteger(cents) ? cents : null;
}

export function parsePercentToBp(raw: string): number | null {
  const cleaned = raw.replace(/[%\s,]/g, '').trim();
  if (cleaned === '' || cleaned === '.' || cleaned === '-') return null;
  if (!/^\d*(\.\d*)?$/.test(cleaned)) return null;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  const intValue = intPart === '' ? 0 : Number(intPart);
  if (!Number.isSafeInteger(intValue)) return null;
  const decimals = (decPart + '000').slice(0, 3);
  let bp = intValue * 100 + Number(decimals.slice(0, 2));
  if (Number(decimals[2] ?? '0') >= 5) bp += 1;
  return Number.isSafeInteger(bp) ? bp : null;
}

export function centsToYuan(cents: Cents): number {
  return cents / 100;
}

export function formatNumber(value: number, digits = 2): string {
  return new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatCents(cents: Cents, digits = 2): string {
  return `¥${formatNumber(centsToYuan(cents), digits)}`;
}

export function formatCentsRounded(cents: Cents): string {
  return `¥${formatNumber(Math.round(centsToYuan(cents)), 0)}`;
}

export function formatBp(bp: Bp): string {
  const value = bp / 100;
  return `${new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)}%`;
}

export function formatMonths(value: number): string {
  return new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}
