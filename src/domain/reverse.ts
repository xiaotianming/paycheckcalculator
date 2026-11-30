import { withMonthlySalary } from './contributions';
import { annualNetFor, calculatePayroll } from './payroll';
import { BONUS_THRESHOLDS, blindSpots } from './tax';
import type {
  CityRules,
  Cents,
  PayrollInput,
  ReverseConstraint,
  ReverseInput,
  ReverseResult,
  ReverseScenario,
} from './types';

const MAX_SALARY: Cents = 100_000_000; // ¥1,000,000 / month
const MAX_BONUS: Cents = 100_000_000; // ¥1,000,000 / year

interface Solution {
  salary: Cents;
  bonus: Cents;
  net: Cents;
}

function netOf(input: PayrollInput, city: CityRules, salary: Cents, bonus: Cents): Cents {
  return annualNetFor(input, city, salary, bonus);
}

function bisectFirst(
  net: (x: Cents) => Cents,
  target: Cents,
  lo: Cents,
  hi: Cents,
): Cents | null {
  if (hi < lo) return null;
  if (net(lo) >= target) return lo;
  if (net(hi) < target) return null;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (net(mid) >= target) hi = mid;
    else lo = mid;
  }
  return hi;
}

export function solveFixedBonus(
  target: Cents,
  bonus: Cents,
  input: PayrollInput,
  city: CityRules,
): Solution | null {
  if (target < 0) return null;
  const netAtZero = netOf(input, city, 0, bonus);
  if (target < netAtZero) return null;
  if (target === netAtZero) return { salary: 0, bonus, net: target };
  const netAtMax = netOf(input, city, MAX_SALARY, bonus);
  if (netAtMax < target) return null;
  const salary = bisectFirst((value) => netOf(input, city, value, bonus), target, 0, MAX_SALARY);
  if (salary == null) return null;
  return { salary, bonus, net: netOf(input, city, salary, bonus) };
}

function uniqueSorted(values: Cents[]): Cents[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

/**
 * Solve fixed salary -> bonus. Bonus tax has downward jumps at thresholds, so
 * split the domain at those thresholds and bisect each monotonic interval.
 */
export function solveFixedSalary(
  target: Cents,
  salary: Cents,
  input: PayrollInput,
  city: CityRules,
): Solution[] {
  if (target < 0) return [];
  const net = (bonus: Cents) => netOf(input, city, salary, bonus);
  const points = uniqueSorted([0, ...BONUS_THRESHOLDS, MAX_BONUS]);
  const solutions: Solution[] = [];
  const candidateBonuses = new Set<Cents>();

  for (const point of points) {
    if (net(point) === target) candidateBonuses.add(point);
  }

  for (let index = 0; index < points.length - 1; index += 1) {
    const lo = points[index] + 1;
    const hi = points[index + 1] - 1;
    if (hi < lo) continue;
    if (net(lo) <= target && target <= net(hi)) {
      const solved = bisectFirst(net, target, lo, hi);
      if (solved != null) candidateBonuses.add(solved);
    }
  }

  for (const bonus of [...candidateBonuses].sort((a, b) => a - b)) {
    solutions.push({ salary, bonus, net: net(bonus) });
  }
  return solutions;
}

/**
 * Solve bonus = months * salary. Both salary and bonus move; split at the
 * salary values where the bonus crosses a bonus-tax threshold.
 */
export function solveBonusMonths(
  target: Cents,
  months: number,
  input: PayrollInput,
  city: CityRules,
): Solution[] {
  if (target < 0) return [];
  const safeMonths = Math.max(0, months);
  if (safeMonths === 0) {
    const solved = solveFixedBonus(target, 0, input, city);
    return solved ? [solved] : [];
  }
  const net = (salary: Cents) => netOf(input, city, salary, Math.round(salary * safeMonths));
  const points = uniqueSorted([
    0,
    ...BONUS_THRESHOLDS.map((threshold) => Math.floor(threshold / safeMonths)),
    MAX_SALARY,
  ]);
  const solutions: Solution[] = [];
  const candidateSalaries = new Set<Cents>();

  for (const point of points) {
    if (net(point) === target) candidateSalaries.add(point);
  }

  for (let index = 0; index < points.length - 1; index += 1) {
    const lo = points[index] + 1;
    const hi = points[index + 1] - 1;
    if (hi < lo) continue;
    if (net(lo) <= target && target <= net(hi)) {
      const solved = bisectFirst(net, target, lo, hi);
      if (solved != null) candidateSalaries.add(solved);
    }
  }

  for (const salary of [...candidateSalaries].sort((a, b) => a - b)) {
    const bonus = Math.round(salary * safeMonths);
    solutions.push({ salary, bonus, net: net(salary) });
  }
  return solutions;
}

export function toScenario(
  solution: Solution,
  input: PayrollInput,
  city: CityRules,
): ReverseScenario {
  const result = calculatePayroll(
    withMonthlySalary({ ...input, bonus: solution.bonus }, solution.salary),
    city,
  );
  const accounts = result.annual.accounts;
  return {
    salary: solution.salary,
    bonus: solution.bonus,
    bonusMonths: solution.salary > 0 ? solution.bonus / solution.salary : 0,
    grossIncome: result.annual.grossIncome,
    tax: result.annual.tax,
    netCash: result.annual.netCash,
    comprehensiveIncome:
      result.annual.netCash
      + accounts.housingFund
      + accounts.medical
      + accounts.pension
      + accounts.personalPension,
    status: Math.abs(result.annual.netCash - solution.net) <= 1 ? 'ok' : 'approx',
  };
}

function pickBest(solutions: Solution[], objective: 'minGross' | 'minTax' | 'maxAccounts', input: PayrollInput, city: CityRules): ReverseScenario[] {
  const scenarios = solutions.map((solution) => toScenario(solution, input, city));
  const unique = new Map<string, ReverseScenario>();
  for (const scenario of scenarios) {
    unique.set(`${scenario.salary}:${scenario.bonus}`, scenario);
  }
  const list = [...unique.values()];
  if (objective === 'minTax') {
    list.sort((a, b) => a.tax - b.tax || a.grossIncome - b.grossIncome);
  } else if (objective === 'maxAccounts') {
    list.sort((a, b) => (b.comprehensiveIncome - b.netCash) - (a.comprehensiveIncome - a.netCash) || a.grossIncome - b.grossIncome);
  } else {
    list.sort((a, b) => a.grossIncome - b.grossIncome || a.tax - b.tax);
  }
  return list.slice(0, 8);
}

function optimize(
  target: Cents,
  constraint: Extract<ReverseConstraint, { type: 'optimize' }>,
  input: PayrollInput,
  city: CityRules,
): Solution[] {
  const maxBonus = Math.min(MAX_BONUS, Math.max(10_000_000, target * 2));
  const candidates = new Set<Cents>([0]);
  for (const threshold of BONUS_THRESHOLDS) {
    if (threshold <= maxBonus) candidates.add(threshold);
  }
  for (const spot of blindSpots()) {
    if (spot.upperBound <= maxBonus) candidates.add(spot.upperBound);
  }
  const step = 100_000; // ¥1,000
  for (let bonus = 0; bonus <= maxBonus; bonus += step) candidates.add(bonus);

  const solutions: Solution[] = [];
  for (const bonus of candidates) {
    const solved = solveFixedBonus(target, bonus, input, city);
    if (!solved) continue;
    if (solved.salary <= 0 && bonus > 0) continue;
    const effectiveMonths = solved.salary > 0 ? bonus / solved.salary : 0;
    if (effectiveMonths + 1e-9 < constraint.minBonusMonths || effectiveMonths - 1e-9 > constraint.maxBonusMonths) {
      continue;
    }
    solutions.push(solved);
  }
  return solutions;
}

function unreachableResult(
  target: Cents,
  input: PayrollInput,
  city: CityRules,
  message: string,
): ReverseResult {
  const base = calculatePayroll(withMonthlySalary({ ...input, bonus: 0 }, 0), city);
  return {
    status: 'unreachable',
    salary: 0,
    bonus: 0,
    bonusMonths: 0,
    grossIncome: base.annual.grossIncome,
    tax: base.annual.tax,
    personalContributions: base.annual.personalContributions,
    netCash: base.annual.netCash,
    comprehensiveIncome: base.annual.netCash + base.annual.accounts.housingFund + base.annual.accounts.medical + base.annual.accounts.pension + base.annual.accounts.personalPension,
    difference: base.annual.netCash - target,
    alternatives: [],
    warnings: [{ code: 'reverse-unreachable', severity: 'error', message }],
  };
}

function buildResult(
  target: Cents,
  solutions: Solution[],
  input: PayrollInput,
  city: CityRules,
  objective: 'minGross' | 'minTax' | 'maxAccounts',
): ReverseResult {
  if (solutions.length === 0) {
    return unreachableResult(target, input, city, '在当前约束与求解范围内无法达到目标税后现金，请放宽年终奖月数/月薪或检查目标是否过低。');
  }
  const alternatives = pickBest(solutions, objective, input, city);
  const best = alternatives[0];
  const difference = best.netCash - target;
  return {
    status: Math.abs(difference) <= 100 ? 'ok' : 'approx',
    salary: best.salary,
    bonus: best.bonus,
    bonusMonths: best.bonusMonths,
    grossIncome: best.grossIncome,
    tax: best.tax,
    personalContributions: calculatePayroll(withMonthlySalary({ ...input, bonus: best.bonus }, best.salary), city).annual.personalContributions,
    netCash: best.netCash,
    comprehensiveIncome: best.comprehensiveIncome,
    difference,
    alternatives,
    warnings: Math.abs(difference) <= 100
      ? []
      : [{ code: 'reverse-approx', severity: 'warn', message: '受金额舍入或税率跳档影响，目标只能近似达到；已返回最接近的方案。' }],
  };
}

export function reversePayroll(input: ReverseInput, baseInput: PayrollInput, city: CityRules): ReverseResult {
  const target = input.targetPeriod === 'monthly'
    ? Math.round(input.targetAnnualNet * 12)
    : Math.round(input.targetAnnualNet);
  if (target <= 0) {
    return unreachableResult(target, baseInput, city, '目标税后现金必须大于 0。');
  }

  const { constraint } = input;
  if (constraint.type === 'fixedBonus') {
    const solved = solveFixedBonus(target, constraint.bonus, baseInput, city);
    return buildResult(target, solved ? [solved] : [], baseInput, city, 'minGross');
  }
  if (constraint.type === 'fixedSalary') {
    const solutions = solveFixedSalary(target, constraint.salary, baseInput, city);
    return buildResult(target, solutions, baseInput, city, 'minGross');
  }
  if (constraint.type === 'bonusMonths') {
    const solutions = solveBonusMonths(target, constraint.months, baseInput, city);
    return buildResult(target, solutions, baseInput, city, 'minGross');
  }
  const solutions = optimize(target, constraint, baseInput, city);
  return buildResult(target, solutions, baseInput, city, constraint.objective);
}

export { MAX_SALARY, MAX_BONUS };
