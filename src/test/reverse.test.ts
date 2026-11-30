import { describe, expect, it } from 'vitest';
import { getCityById } from '../data/cities';
import { createDefaultInput } from '../data/defaults';
import { calculatePayroll } from '../domain/payroll';
import { reversePayroll, solveFixedBonus, solveFixedSalary } from '../domain/reverse';

const yuan = (value: number) => Math.round(value * 100);

function fixture() {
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

describe('reverse calculation', () => {
  it('round-trips fixed bonus', () => {
    const { city, input } = fixture();
    const target = calculatePayroll(input, city).annual.netCash;
    const solved = solveFixedBonus(target, input.bonus, input, city);
    expect(solved?.salary).toBe(input.salary);
    const forward = calculatePayroll({ ...input, salary: solved!.salary }, city);
    expect(Math.abs(forward.annual.netCash - target)).toBeLessThanOrEqual(1);
  });

  it('round-trips bonus months and fixed salary', () => {
    const { city, input } = fixture();
    const target = calculatePayroll(input, city).annual.netCash;
    const months = reversePayroll(
      { targetAnnualNet: target, targetPeriod: 'annual', constraint: { type: 'bonusMonths', months: 3 } },
      input,
      city,
    );
    expect(months.status).toBe('ok');
    expect(Math.abs(months.netCash - target)).toBeLessThanOrEqual(1);
    expect(Math.abs(months.bonus - months.salary * 3)).toBeLessThanOrEqual(3);

    const salary = reversePayroll(
      { targetAnnualNet: target, targetPeriod: 'annual', constraint: { type: 'fixedSalary', salary: input.salary } },
      input,
      city,
    );
    expect(salary.status).toBe('ok');
    expect(salary.bonus).toBe(input.bonus);
    expect(Math.abs(salary.netCash - target)).toBeLessThanOrEqual(1);
  });

  it('finds the pre-jump solution near a bonus blind spot', () => {
    const { city, input } = fixture();
    const atThreshold = calculatePayroll({ ...input, bonus: yuan(36_000) }, city).annual.netCash;
    const solutions = solveFixedSalary(atThreshold, input.salary, input, city);
    expect(solutions.some((solution) => solution.bonus === yuan(36_000))).toBe(true);
  });

  it('returns unreachable for a target below the fixed-bonus floor', () => {
    const { city, input } = fixture();
    const result = reversePayroll(
      { targetAnnualNet: 1, targetPeriod: 'annual', constraint: { type: 'fixedBonus', bonus: yuan(90_000) } },
      input,
      city,
    );
    expect(result.status).toBe('unreachable');
  });

  it('optimizes to an exact/approx target', () => {
    const { city, input } = fixture();
    const target = calculatePayroll(input, city).annual.netCash;
    const result = reversePayroll(
      {
        targetAnnualNet: target,
        targetPeriod: 'annual',
        constraint: { type: 'optimize', minBonusMonths: 0, maxBonusMonths: 12, objective: 'minGross' },
      },
      input,
      city,
    );
    expect(['ok', 'approx']).toContain(result.status);
    expect(Math.abs(result.netCash - target)).toBeLessThanOrEqual(100);
  });
});

describe('reverse with split salary', () => {
  it('preserves the basic/performance ratio and still hits the target', () => {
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
      bonus: 0,
    };
    const target = calculatePayroll(split, city).annual.netCash;
    const result = reversePayroll(
      { targetAnnualNet: target, targetPeriod: 'annual', constraint: { type: 'fixedSalary', salary: yuan(20_000) } },
      split,
      city,
    );
    expect(result.status).toBe('ok');
    expect(result.bonus).toBe(0);
    expect(Math.abs(result.netCash - target)).toBeLessThanOrEqual(1);
  });
});
