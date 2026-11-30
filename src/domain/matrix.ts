import { withMonthlySalary } from './contributions';
import { calculatePayroll } from './payroll';
import { solveBonusMonths } from './reverse';
import type { Cents, CityRules, PayrollInput, ReverseScenario } from './types';

export const DEFAULT_SALARY_ROWS: Cents[] = [
  5_000, 8_000, 10_000, 15_000, 20_000, 30_000, 50_000, 80_000, 100_000,
].map((value) => value * 100);

export const DEFAULT_BONUS_MONTHS = Array.from({ length: 13 }, (_, index) => index);

export const DEFAULT_TARGET_ROWS: Cents[] = [
  100_000, 150_000, 200_000, 300_000, 500_000, 800_000,
].map((value) => value * 100);

export interface ForwardMatrixCell {
  salary: Cents;
  bonusMonths: number;
  bonus: Cents;
  gross: Cents;
  tax: Cents;
  netCash: Cents;
  delta: Cents;
}

export interface ReverseMatrixCell {
  target: Cents;
  bonusMonths: number;
  scenario: ReverseScenario | null;
}

export function buildForwardMatrix(
  input: PayrollInput,
  city: CityRules,
  target: Cents,
  salaryRows: Cents[] = DEFAULT_SALARY_ROWS,
  monthsColumns: number[] = DEFAULT_BONUS_MONTHS,
): { salaryRows: Cents[]; months: number[]; rows: ForwardMatrixCell[][] } {
  const rows = salaryRows.map((salary) => monthsColumns.map((months) => {
    const bonus = Math.round(salary * months);
    const result = calculatePayroll(withMonthlySalary({ ...input, bonus }, salary), city);
    return {
      salary,
      bonusMonths: months,
      bonus,
      gross: result.annual.grossIncome,
      tax: result.annual.tax,
      netCash: result.annual.netCash,
      delta: result.annual.netCash - target,
    };
  }));
  return { salaryRows, months: monthsColumns, rows };
}

export function buildReverseMatrix(
  input: PayrollInput,
  city: CityRules,
  targetRows: Cents[] = DEFAULT_TARGET_ROWS,
  monthsColumns: number[] = DEFAULT_BONUS_MONTHS,
): { targetRows: Cents[]; months: number[]; rows: ReverseMatrixCell[][] } {
  const rows = targetRows.map((target) => monthsColumns.map((months) => {
    const solutions = solveBonusMonths(target, months, input, city);
    if (solutions.length === 0) {
      return { target, bonusMonths: months, scenario: null };
    }
    const best = solutions
      .map((solution) => {
        const result = calculatePayroll(withMonthlySalary({ ...input, bonus: solution.bonus }, solution.salary), city);
        const accounts = result.annual.accounts;
        const scenario: ReverseScenario = {
          salary: solution.salary,
          bonus: solution.bonus,
          bonusMonths: months,
          grossIncome: result.annual.grossIncome,
          tax: result.annual.tax,
          netCash: result.annual.netCash,
          comprehensiveIncome:
            result.annual.netCash
            + accounts.housingFund
            + accounts.medical
            + accounts.pension
            + accounts.personalPension,
          status: 'ok',
        };
        return scenario;
      })
      .sort((a, b) => a.grossIncome - b.grossIncome || a.tax - b.tax)[0];
    return { target, bonusMonths: months, scenario: best };
  }));
  return { targetRows, months: monthsColumns, rows };
}
