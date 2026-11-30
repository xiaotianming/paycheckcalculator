import { getCityById, DEFAULT_CITY_ID } from './cities';
import type { CityRules, PayrollInput } from '../domain/types';

const yuan = (value: number): number => Math.round(value * 100);

export function createDefaultInput(city: CityRules = getCityById(DEFAULT_CITY_ID)): PayrollInput {
  return {
    cityId: city.id,
    payYear: 2026,
    incomeMode: 'monthly',
    salaryStructure: 'combined',
    salary: yuan(20_000),
    basicSalary: yuan(20_000),
    performanceSalary: 0,
    bonus: yuan(30_000),
    bonusMonth: 12,
    socialBaseMode: 'salary',
    housingFundBaseMode: 'salary',
    dailyWorkHours: 8,
    monthlyWorkDays: 21.75,
    medicalTierId: city.medical.defaultTierId,
    housingFund: {
      personalBp: city.housingFund.personalBp,
      companyBp: city.housingFund.companyBp,
      useSupplementary: false,
      supplementaryBp: city.housingFund.supplementary?.defaultBp ?? 0,
    },
    taxMethod: 'auto',
    deductionMode: 'detail',
    deductionDetail: {
      childrenEducation: { count: 0, share: 1 },
      infantCare: { count: 0, share: 1 },
      continuingEducation: 'none',
      housingLoan: { enabled: false, share: 1 },
      housingRent: { enabled: false, monthly: city.rentDeductionMonthly ?? yuan(1_100) },
      elderlySupport: { onlyChild: false, monthly: 0 },
      otherMonthly: 0,
    },
    deductionTotal: 0,
    personalPension: { enabled: false, monthly: 0, deductFromCash: true },
  };
}

/** Reset city-specific fields while preserving salary, bonus and deductions. */
export function switchCity(input: PayrollInput, city: CityRules): PayrollInput {
  const tier = city.medical.tiers.find((item) => item.id === input.medicalTierId)
    ?? city.medical.tiers.find((item) => item.id === city.medical.defaultTierId)
    ?? city.medical.tiers[0];
  return {
    ...input,
    cityId: city.id,
    medicalTierId: tier.id,
    housingFund: {
      personalBp: city.housingFund.personalBp,
      companyBp: city.housingFund.companyBp,
      useSupplementary: false,
      supplementaryBp: city.housingFund.supplementary?.defaultBp ?? 0,
    },
    deductionDetail: {
      ...input.deductionDetail,
      housingRent: {
        ...input.deductionDetail.housingRent,
        monthly: city.rentDeductionMonthly ?? input.deductionDetail.housingRent.monthly,
      },
    },
    overrides: undefined,
  };
}
