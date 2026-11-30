import { describe, expect, it } from 'vitest';
import { getCityById } from '../data/cities';
import { createDefaultInput } from '../data/defaults';
import { calculatePayroll } from '../domain/payroll';

const yuan = (value: number) => Math.round(value * 100);

function beijingGoldenInput() {
  const city = getCityById('beijing');
  const input = createDefaultInput(city);
  return {
    city,
    input: {
      ...input,
      salary: yuan(30_000),
      bonus: yuan(90_000),
      bonusMonth: 12,
      housingFund: { ...input.housingFund, personalBp: 1200, companyBp: 1200 },
    },
  };
}

describe('payroll calculation', () => {
  it('matches the Beijing golden case', () => {
    const { city, input } = beijingGoldenInput();
    const result = calculatePayroll(input, city);
    const personal = result.contributions.reduce((sum, line) => sum + line.personal, 0);
    expect(personal).toBe(yuan(6_753));
    expect(result.annual.taxMethods.chosen).toBe('separate');
    expect(result.annual.taxMethods.separate.bonusTax).toBe(yuan(8_790));
    expect(result.annual.tax).toBe(yuan(35_662.8));
    expect(result.annual.netCash).toBe(yuan(333_301.2));
    expect(result.monthly.reduce((sum, row) => sum + row.netCash, 0)).toBe(yuan(333_301.2));
    expect(result.annual.reconciliation.delta).toBe(0);
    expect(result.annual.accounts.housingFund).toBe(yuan(86_400));
    expect(result.annual.accounts.medical).toBe(yuan(7_200));
    expect(result.annual.accounts.pension).toBe(yuan(28_800));
  });

  it('clamps bases and handles a zero salary', () => {
    const city = getCityById('changsha');
    const input = createDefaultInput(city);
    const low = calculatePayroll({ ...input, salary: yuan(1_000), bonus: 0 }, city);
    expect(low.contributions.find((line) => line.id === 'pension')?.base).toBe(city.socialBase.floor);
    const high = calculatePayroll({ ...input, salary: yuan(50_000), bonus: 0 }, city);
    expect(high.contributions.find((line) => line.id === 'health' || line.id === 'medical')?.base).toBe(city.socialBase.ceil);
    const zero = calculatePayroll({ ...input, salary: 0, bonus: 0 }, city);
    expect(zero.monthly.every((row) => row.personalContributions === 0)).toBe(true);
    expect(zero.annual.netCash).toBe(0);
  });

  it('keeps Shenzhen medical tiers distinct', () => {
    const city = getCityById('shenzhen');
    const input = createDefaultInput(city);
    const tier1 = calculatePayroll({ ...input, salary: yuan(20_000), bonus: 0, medicalTierId: 'tier1' }, city);
    const tier2 = calculatePayroll({ ...input, salary: yuan(20_000), bonus: 0, medicalTierId: 'tier2' }, city);
    expect(tier2.annual.accounts.medical).toBe(0);
    expect(tier1.annual.accounts.medical).toBeGreaterThan(0);
  });
});

describe('edge cases', () => {
  it('warns about year-end bonus blind spots', () => {
    const { city, input } = beijingGoldenInput();
    const result = calculatePayroll({ ...input, bonus: yuan(36_001) }, city);
    expect(result.annual.taxMethods.chosen).toBe('separate');
    expect(result.annual.warnings.some((warning) => warning.code === 'bonus-blind-spot')).toBe(true);
  });

  it('forces combined bonus tax after 2027', () => {
    const { city, input } = beijingGoldenInput();
    const result = calculatePayroll({ ...input, payYear: 2028 }, city);
    expect(result.annual.taxMethods.separateAvailable).toBe(false);
    expect(result.annual.taxMethods.chosen).toBe('combined');
    expect(result.annual.warnings.some((warning) => warning.code === 'bonus-policy-expired')).toBe(true);
  });
});

describe('base salary and performance pay split', () => {
  it('uses basic salary as the contribution base while taxing total salary', () => {
    const city = getCityById('changsha');
    const base = createDefaultInput(city);
    const split = {
      ...base,
      salaryStructure: 'split' as const,
      salary: yuan(20_000),
      basicSalary: yuan(10_000),
      performanceSalary: yuan(10_000),
      socialBaseMode: 'basic' as const,
      housingFundBaseMode: 'basic' as const,
    };
    const result = calculatePayroll(split, city);
    const pension = result.contributions.find((line) => line.id === 'pension');
    const housing = result.contributions.find((line) => line.id === 'housingFund');
    expect(pension?.base).toBe(yuan(10_000));
    expect(housing?.base).toBe(yuan(10_000));
    expect(result.annual.personalContributions).toBe(yuan(1_845) * 12);

    const totalBase = calculatePayroll(
      { ...split, socialBaseMode: 'salary', housingFundBaseMode: 'salary' },
      city,
    );
    expect(totalBase.annual.personalContributions).toBe(yuan(3_675) * 12);
    expect(result.annual.grossIncome).toBe(totalBase.annual.grossIncome);
    expect(result.annual.tax).toBeGreaterThan(totalBase.annual.tax);
  });

  it('keeps the split ratio when total salary changes for reverse calculations', async () => {
    const { withMonthlySalary } = await import('../domain/contributions');
    const city = getCityById('changsha');
    const base = createDefaultInput(city);
    const split = {
      ...base,
      salaryStructure: 'split' as const,
      salary: yuan(20_000),
      basicSalary: yuan(10_000),
      performanceSalary: yuan(10_000),
    };
    const next = withMonthlySalary(split, yuan(30_000));
    expect(next.basicSalary).toBe(yuan(15_000));
    expect(next.performanceSalary).toBe(yuan(15_000));
    expect(next.salary).toBe(yuan(30_000));
  });
});

describe('hourly wage and annual housing fund base', () => {
  it('calculates hourly wages from daily hours and monthly paid days', () => {
    const city = getCityById('changsha');
    const input = { ...createDefaultInput(city), salary: yuan(20_000), basicSalary: yuan(20_000), bonus: 0 };
    const result = calculatePayroll(input, city);
    expect(result.annual.hourly?.monthlyHours).toBeCloseTo(174);
    expect(result.annual.hourly?.preTax).toBe(11_494);
    const longer = calculatePayroll({ ...input, dailyWorkHours: 10 }, city);
    expect(longer.annual.hourly?.preTax).toBeLessThan(result.annual.hourly!.preTax);
    expect(longer.annual.hourly?.monthlyHours).toBeCloseTo(217.5);
  });

  it('supports housing fund base from annual total compensation', () => {
    const city = getCityById('changsha');
    const input = {
      ...createDefaultInput(city),
      salary: yuan(20_000),
      basicSalary: yuan(20_000),
      bonus: yuan(30_000),
      housingFundBaseMode: 'annual' as const,
    };
    const result = calculatePayroll(input, city);
    const housing = result.contributions.find((line) => line.id === 'housingFund');
    expect(housing?.base).toBe(yuan(22_500));
    expect(housing?.personal).toBe(yuan(1_800));
  });
});
