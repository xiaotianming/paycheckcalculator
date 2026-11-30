import {
  calculateContributions,
  calculateMedicalAccount,
  getPersonalPensionMonthly,
  getSpecialDeductionMonthly,
  housingFundLine,
  sumLines,
  withMonthlySalary,
} from './contributions';
import { effectiveRateBp, annualTax, bonusSeparateAvailable, bonusSeparateTax, findBlindSpot } from './tax';
import type {
  AnnualSummary,
  CityRules,
  MonthlyAccountCredits,
  MonthlyRow,
  PayrollInput,
  PayrollResult,
  TaxMethodComparison,
  TaxMethodResult,
  Warning,
} from './types';

const yuan = (value: number): number => Math.round(value * 100);

function warning(code: string, severity: Warning['severity'], message: string): Warning {
  return { code, severity, message };
}

export function calculatePayroll(input: PayrollInput, city: CityRules): PayrollResult {
  const salary = Math.max(0, input.salary);
  const bonus = Math.max(0, input.bonus);
  const bonusMonth = Math.min(12, Math.max(1, Math.round(input.bonusMonth || 12)));
  const year = input.payYear || new Date().getFullYear();

  const { lines, medicalTier, socialRaw, housingRaw } = calculateContributions(input, city);
  const hfLine = housingFundLine(lines);
  const housingFundPersonal = hfLine?.personal ?? 0;
  const housingFundCompany = hfLine?.company ?? 0;
  const personalContribMonthly = sumLines(lines, 'personal');
  const employerContribMonthly = sumLines(lines, 'company');
  const pensionLine = lines.find((line) => line.id === 'pension');
  const medicalLine = lines.find((line) => line.id === 'medical');

  const specialDeductionMonthly = getSpecialDeductionMonthly(
    input.deductionDetail,
    input.deductionMode,
    input.deductionTotal,
  );
  const personalPensionMonthly = getPersonalPensionMonthly(input);
  const personalPensionCashMonthly = input.personalPension?.enabled && input.personalPension.deductFromCash
    ? personalPensionMonthly
    : 0;

  const annualSalary = salary * 12;
  const annualPersonalContrib = personalContribMonthly * 12;
  const annualHousingFundPersonal = housingFundPersonal * 12;
  const annualHousingFundCompany = housingFundCompany * 12;
  const annualSpecialDeduction = specialDeductionMonthly * 12;
  const annualPersonalPension = personalPensionMonthly * 12;

  const salaryTaxableRaw =
    annualSalary
    - annualPersonalContrib
    - yuan(60_000)
    - annualSpecialDeduction
    - annualPersonalPension;
  const salaryTaxOnly = annualTax(Math.max(0, salaryTaxableRaw));
  const combinedTotalTax = annualTax(Math.max(0, salaryTaxableRaw + bonus));
  const combinedBonusTax = combinedTotalTax - salaryTaxOnly;
  const separateAvailable = bonusSeparateAvailable(year);
  const separateBonusTax = bonus > 0 ? bonusSeparateTax(bonus) : 0;
  const separateTotalTax = salaryTaxOnly + separateBonusTax;

  const personalPensionCashAnnual = personalPensionCashMonthly * 12;
  const netBase = annualSalary + bonus - annualPersonalContrib - personalPensionCashAnnual;
  const separateResult: TaxMethodResult = {
    bonusTax: separateBonusTax,
    totalTax: separateTotalTax,
    netCash: netBase - separateTotalTax,
  };
  const combinedResult: TaxMethodResult = {
    bonusTax: combinedBonusTax,
    totalTax: combinedTotalTax,
    netCash: netBase - combinedTotalTax,
  };

  let chosen: 'separate' | 'combined';
  if (!separateAvailable || input.taxMethod === 'combined') {
    chosen = 'combined';
  } else if (input.taxMethod === 'separate') {
    chosen = 'separate';
  } else {
    chosen = separateTotalTax <= combinedTotalTax ? 'separate' : 'combined';
  }
  const chosenTotalTax = chosen === 'separate' ? separateTotalTax : combinedTotalTax;
  const taxMethods: TaxMethodComparison = {
    separate: separateResult,
    combined: combinedResult,
    chosen,
    separateAvailable,
    saving: Math.abs(separateTotalTax - combinedTotalTax),
  };

  const medicalAccountMonthly = calculateMedicalAccount(
    medicalTier.personalAccount,
    medicalLine?.base ?? 0,
    input.age,
  );
  const pensionAccountMonthly = pensionLine?.personal ?? 0;
  const housingFundAccountMonthly = housingFundPersonal + housingFundCompany;

  const monthly: MonthlyRow[] = [];
  let cumulativeTaxable = 0;
  let previousCumulativeTax = 0;
  let withheldTotal = 0;

  for (let month = 1; month <= 12; month += 1) {
    const bonusThisMonth = month === bonusMonth ? bonus : 0;
    let taxableIncrement =
      salary
      - personalContribMonthly
      - yuan(5_000)
      - specialDeductionMonthly
      - personalPensionMonthly;
    if (chosen === 'combined') taxableIncrement += bonusThisMonth;

    cumulativeTaxable += taxableIncrement;
    const cumulativeTax = annualTax(Math.max(0, cumulativeTaxable));
    const taxWithheld = Math.max(0, cumulativeTax - previousCumulativeTax);
    previousCumulativeTax = cumulativeTax;

    const bonusTaxSeparate = chosen === 'separate' && month === bonusMonth ? separateBonusTax : 0;
    const netCash =
      salary
      + bonusThisMonth
      - personalContribMonthly
      - taxWithheld
      - bonusTaxSeparate
      - personalPensionCashMonthly;

    withheldTotal += taxWithheld + bonusTaxSeparate;

    monthly.push({
      month,
      grossSalary: salary,
      bonus: bonusThisMonth,
      gross: salary + bonusThisMonth,
      personalContributions: personalContribMonthly,
      housingFundPersonal,
      specialDeduction: specialDeductionMonthly,
      personalPensionCash: personalPensionCashMonthly,
      taxableCumulative: Math.max(0, cumulativeTaxable),
      taxWithheld,
      bonusTaxSeparate,
      netCash,
      accounts: {
        pension: pensionAccountMonthly,
        medical: medicalAccountMonthly,
        housingFund: housingFundAccountMonthly,
        personalPension: personalPensionMonthly,
      },
    });
  }

  const annualNetCash = monthly.reduce((sum, row) => sum + row.netCash, 0);
  const annualAccounts = monthly.reduce<MonthlyAccountCredits>(
    (acc, row) => ({
      pension: acc.pension + row.accounts.pension,
      medical: acc.medical + row.accounts.medical,
      housingFund: acc.housingFund + row.accounts.housingFund,
      personalPension: acc.personalPension + row.accounts.personalPension,
    }),
    { pension: 0, medical: 0, housingFund: 0, personalPension: 0 },
  );
  const employerContributions = employerContribMonthly * 12;
  const grossIncome = annualSalary + bonus;
  const monthlyHours = (Number(input.dailyWorkHours) || 0) * (Number(input.monthlyWorkDays) || 0);
  const basicMonthly = input.salaryStructure === 'split' ? Math.max(0, input.basicSalary ?? 0) : salary;
  const hourly = monthlyHours > 0
    ? {
        monthlyHours,
        preTax: Math.round(salary / monthlyHours),
        basic: Math.round(basicMonthly / monthlyHours),
        net: Math.round(annualNetCash / 12 / monthlyHours),
      }
    : null;
  const warnings: Warning[] = [];

  if (city.verification !== 'official') {
    warnings.push(warning(
      'city-unverified',
      city.verification === 'partial' ? 'warn' : 'error',
      `${city.name}的城市参数为${city.verification === 'partial' ? '部分核验' : '待核验'}数据，请以当地人社/医保/公积金中心最新通知为准，可在“城市参数覆盖”中手动修正。`,
    ));
  }
  if (!separateAvailable) {
    warnings.push(warning('bonus-policy-expired', 'warn', `${year} 年已超出年终奖单独计税政策有效期（至 2027-12-31），当前强制并入综合所得。`));
  }
  if (monthlyHours <= 0) {
    warnings.push(warning('work-hours-invalid', 'warn', '每天工作时长和每月计薪天数必须大于 0，当前无法计算单位时薪。'));
  }
  if (salary <= 0 && bonus > 0) {
    warnings.push(warning('no-salary', 'warn', '税前月薪为 0，仅计算年终奖；这通常不符合真实雇佣关系，请确认输入。'));
  }
  if (input.salaryStructure === 'split' && input.salary > 0 && (input.socialBaseMode === 'basic' || input.housingFundBaseMode === 'basic') && (input.basicSalary ?? 0) <= 0) {
    warnings.push(warning('basic-salary-zero', 'warn', '基本工资为 0，按基本工资计算的五险一金将为 0；如不符合实际，请填写基本工资或切换为按总月薪/手动基数。'));
  }
  if (city.socialBase.floor > city.socialBase.ceil) {
    warnings.push(warning('invalid-social-base', 'error', '社保基数下限大于上限，请检查城市参数覆盖。'));
  }
  if (city.housingFundBase.floor > city.housingFundBase.ceil) {
    warnings.push(warning('invalid-housing-base', 'error', '公积金基数下限大于上限，请检查城市参数覆盖。'));
  }
  if (socialRaw > 0 && socialRaw < city.socialBase.floor) {
    warnings.push(warning('social-floor', 'info', `社保缴费基数低于${city.name}下限，社保按下限 ${(city.socialBase.floor / 100).toLocaleString('zh-CN')} 元计算。`));
  }
  if (socialRaw > city.socialBase.ceil) {
    warnings.push(warning('social-ceil', 'info', `社保缴费基数超过${city.name}上限，社保按上限 ${(city.socialBase.ceil / 100).toLocaleString('zh-CN')} 元计算。`));
  }
  if (housingRaw > 0 && housingRaw < city.housingFundBase.floor) {
    warnings.push(warning('housing-floor', 'info', `公积金缴费基数低于${city.name}下限，公积金按下限 ${(city.housingFundBase.floor / 100).toLocaleString('zh-CN')} 元计算。`));
  }
  if (housingRaw > city.housingFundBase.ceil) {
    warnings.push(warning('housing-ceil', 'info', `公积金缴费基数超过${city.name}上限，公积金按上限 ${(city.housingFundBase.ceil / 100).toLocaleString('zh-CN')} 元计算。`));
  }
  if (input.socialBaseMode === 'custom' || input.housingFundBaseMode === 'custom') {
    warnings.push(warning('custom-base', 'info', '当前使用了手动缴费基数；请确认与实际工资条/申报基数一致。'));
  }
  if (city.housingFund.ratesMustMatch && input.housingFund.personalBp !== input.housingFund.companyBp) {
    warnings.push(warning('housing-rate-mismatch', 'warn', '该城市通常要求单位与个人公积金比例一致，请核对。'));
  }
  if (input.housingFund.personalBp < city.housingFund.minBp || input.housingFund.personalBp > city.housingFund.maxBp) {
    warnings.push(warning('housing-rate-range', 'warn', `公积金个人比例超出${city.name}允许范围（${city.housingFund.minBp / 100}%–${city.housingFund.maxBp / 100}%）。`));
  }
  if (input.deductionDetail.housingLoan.enabled && input.deductionDetail.housingRent.enabled) {
    warnings.push(warning('loan-rent-conflict', 'warn', '住房贷款利息与住房租金通常不能同时享受，请二选一。'));
  }
  if (input.personalPension?.enabled && input.personalPension.monthly > yuan(1_000)) {
    warnings.push(warning('personal-pension-cap', 'warn', '个人养老金税前扣除上限为 1,000 元/月（12,000 元/年），计算已按上限处理。'));
  }
  if (chosen === 'separate') {
    const spot = findBlindSpot(bonus);
    if (spot) {
      warnings.push(warning(
        'bonus-blind-spot',
        'warn',
        `年终奖 ${(bonus / 100).toLocaleString('zh-CN')} 元处于单独计税跳档盲区：临界点 ${(spot.threshold / 100).toLocaleString('zh-CN')} 元到手 ${(spot.netAtThreshold / 100).toLocaleString('zh-CN')} 元；建议降到临界点或提高到 ${(spot.upperBound / 100).toLocaleString('zh-CN')} 元以上后再比较。`,
      ));
    }
  }
  if (input.personalPension?.enabled && !input.personalPension.deductFromCash) {
    warnings.push(warning('personal-pension-tax-only', 'info', '个人养老金仅用于计税扣除，未从到手现金中扣除；若通过工资缴款，请开启“从到手现金扣除”。'));
  }
  const negativeMonth = monthly.find((row) => row.netCash < 0);
  if (negativeMonth) {
    warnings.push(warning('negative-net', 'warn', `第 ${negativeMonth.month} 月到手为负数，通常因工资低于社保/公积金下限或扣除项过高，请核对。`));
  }

  const annual: AnnualSummary = {
    grossIncome,
    salaryIncome: annualSalary,
    bonus,
    personalContributions: annualPersonalContrib,
    housingFundPersonal: annualHousingFundPersonal,
    housingFundCompany: annualHousingFundCompany,
    personalPensionCash: personalPensionCashAnnual,
    employerContributions,
    employerCost: grossIncome + employerContributions,
    tax: chosenTotalTax,
    netCash: annualNetCash,
    netCashMonthlyAverage: Math.round(annualNetCash / 12),
    accounts: annualAccounts,
    taxMethods,
    reconciliation: {
      withheld: withheldTotal,
      liability: chosenTotalTax,
      delta: withheldTotal - chosenTotalTax,
    },
    effectiveTaxRateBp: effectiveRateBp(chosenTotalTax, grossIncome),
    hourly,
    warnings,
  };

  return {
    annual,
    monthly,
    contributions: lines,
    medicalTier,
    city,
  };
}

export function annualNetFor(
  input: PayrollInput,
  city: CityRules,
  salary: number,
  bonus: number,
): number {
  return calculatePayroll(
    withMonthlySalary({ ...input, bonus: Math.max(0, Math.round(bonus)) }, salary),
    city,
  ).annual.netCash;
}

