import type { CityOverride, PayrollInput } from '../domain/types';

const INPUT_KEY = 'paycheckcalculator:v1:input';
const OVERRIDES_KEY = 'paycheckcalculator:v1:cityOverrides';
const THEME_KEY = 'paycheckcalculator:v1:theme';

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadInput(fallback: PayrollInput): PayrollInput {
  if (typeof window === 'undefined') return fallback;
  const stored = safeParse<Partial<PayrollInput>>(window.localStorage.getItem(INPUT_KEY));
  if (!stored || typeof stored !== 'object') return fallback;
  return {
    ...fallback,
    ...stored,
    housingFund: { ...fallback.housingFund, ...(stored.housingFund ?? {}) },
    deductionDetail: {
      ...fallback.deductionDetail,
      ...(stored.deductionDetail ?? {}),
      childrenEducation: {
        ...fallback.deductionDetail.childrenEducation,
        ...(stored.deductionDetail?.childrenEducation ?? {}),
      },
      infantCare: {
        ...fallback.deductionDetail.infantCare,
        ...(stored.deductionDetail?.infantCare ?? {}),
      },
      housingLoan: {
        ...fallback.deductionDetail.housingLoan,
        ...(stored.deductionDetail?.housingLoan ?? {}),
      },
      housingRent: {
        ...fallback.deductionDetail.housingRent,
        ...(stored.deductionDetail?.housingRent ?? {}),
      },
      elderlySupport: {
        ...fallback.deductionDetail.elderlySupport,
        ...(stored.deductionDetail?.elderlySupport ?? {}),
      },
    },
    personalPension: {
      ...(fallback.personalPension ?? { enabled: false, monthly: 0, deductFromCash: true }),
      ...(stored.personalPension ?? {}),
    },
  };
}

export function saveInput(input: PayrollInput): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INPUT_KEY, JSON.stringify(input));
  } catch {
    // Storage may be blocked in private mode; the calculator still works.
  }
}

export function loadOverrides(): Record<string, CityOverride> {
  if (typeof window === 'undefined') return {};
  return safeParse<Record<string, CityOverride>>(window.localStorage.getItem(OVERRIDES_KEY)) ?? {};
}

export function saveOverrides(overrides: Record<string, CityOverride>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore unavailable storage.
  }
}

export function loadTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore unavailable storage.
  }
}

export function clearAll(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(INPUT_KEY);
    window.localStorage.removeItem(OVERRIDES_KEY);
    window.localStorage.removeItem(THEME_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}
