import { mulRate } from './money';
import type {
  Cents,
  CityOverride,
  CityRules,
  ContributionLine,
  DeductionDetail,
  MedicalTier,
  PayrollInput,
} from './types';

const yuan = (value: number): Cents => Math.round(value * 100);


export function mergeCityOverrides(prev: CityOverride | undefined, patch: CityOverride): CityOverride {
  const next: CityOverride = { ...prev, ...patch };
  if (patch.socialBase) next.socialBase = { ...prev?.socialBase, ...patch.socialBase };
  if (patch.housingFundBase) next.housingFundBase = { ...prev?.housingFundBase, ...patch.housingFundBase };
  if (patch.pension) next.pension = { ...prev?.pension, ...patch.pension };
  if (patch.unemployment) next.unemployment = { ...prev?.unemployment, ...patch.unemployment };
  if (patch.injury) next.injury = { ...prev?.injury, ...patch.injury };
  if (patch.maternity) next.maternity = { ...prev?.maternity, ...patch.maternity };
  if (patch.criticalIllness) next.criticalIllness = { ...prev?.criticalIllness, ...patch.criticalIllness };
  if (patch.housingFund) next.housingFund = { ...prev?.housingFund, ...patch.housingFund };
  if (patch.medicalTiers) {
    next.medicalTiers = { ...(prev?.medicalTiers ?? {}) };
    for (const [tierId, tierPatch] of Object.entries(patch.medicalTiers)) {
      next.medicalTiers[tierId] = { ...(prev?.medicalTiers?.[tierId] ?? {}), ...tierPatch };
    }
  }
  return next;
}

export function applyCityOverride(city: CityRules, override?: CityOverride): CityRules {
  if (!override) return city;
  return {
    ...city,
    socialBase: override.socialBase ? { ...city.socialBase, ...override.socialBase } : city.socialBase,
    housingFundBase: override.housingFundBase
      ? { ...city.housingFundBase, ...override.housingFundBase }
      : city.housingFundBase,
    pension: override.pension ? { ...city.pension, ...override.pension } : city.pension,
    unemployment: override.unemployment
      ? { ...city.unemployment, ...override.unemployment }
      : city.unemployment,
    injury: override.injury ? { ...city.injury, ...override.injury } : city.injury,
    maternity: override.maternity
      ? { ...(city.maternity ?? { personalBp: 0, companyBp: 0 }), ...override.maternity }
      : city.maternity,
    criticalIllness: override.criticalIllness
      ? { ...(city.criticalIllness ?? {}), ...override.criticalIllness }
      : city.criticalIllness,
    housingFund: override.housingFund
      ? { ...city.housingFund, ...override.housingFund }
      : city.housingFund,
    medical: {
      ...city.medical,
      tiers: city.medical.tiers.map((tier) => {
        const patch = override.medicalTiers?.[tier.id];
        return patch ? { ...tier, ...patch } : tier;
      }),
    },
  };
}

export function clampBase(raw: Cents, limit: { floor: Cents; ceil: Cents; rounding?: 'none' | 'yuan' | 'jiao' }): Cents {
  if (raw <= 0) return 0;
  const clamped = Math.min(Math.max(raw, limit.floor), limit.ceil);
  let rounded = clamped;
  if (limit.rounding === 'yuan') {
    rounded = Math.round(clamped / 100) * 100;
  } else if (limit.rounding === 'jiao') {
    rounded = Math.round(clamped / 10) * 10;
  }
  return Math.min(Math.max(rounded, limit.floor), limit.ceil);
}


/** Change total monthly salary while preserving the current basic/performance split ratio. */
export function withMonthlySalary(input: PayrollInput, salaryCents: Cents): PayrollInput {
  const salary = Math.max(0, Math.round(salaryCents));
  if (input.salaryStructure !== 'split') {
    return { ...input, salary, basicSalary: salary, performanceSalary: 0 };
  }
  const basic = Math.max(0, input.basicSalary ?? 0);
  const performance = Math.max(0, input.performanceSalary ?? 0);
  const total = basic + performance;
  if (total <= 0) {
    return { ...input, salary, basicSalary: salary, performanceSalary: 0 };
  }
  const nextBasic = Math.min(salary, Math.round((salary * basic) / total));
  return { ...input, salary, basicSalary: nextBasic, performanceSalary: salary - nextBasic };
}

export function getMedicalTier(city: CityRules, tierId?: string): MedicalTier {
  return city.medical.tiers.find((tier) => tier.id === tierId) ?? city.medical.tiers.find((tier) => tier.id === city.medical.defaultTierId) ?? city.medical.tiers[0];
}

export function calculateMedicalAccount(
  rule: MedicalTier['personalAccount'],
  base: Cents,
  age?: number,
): Cents {
  if (rule.type === 'none') return 0;
  if (rule.type === 'fixed') return Math.max(0, rule.amountPerMonth ?? 0);
  let rateBp = rule.rateBp ?? 0;
  let fixed = rule.amountPerMonth ?? 0;
  if (rule.type === 'ageBands' && rule.bands && rule.bands.length > 0) {
    const band = rule.bands.find((item) => (item.maxAge == null ? true : (age ?? 30) <= item.maxAge)) ?? rule.bands[rule.bands.length - 1];
    rateBp = band.rateBp ?? rateBp;
    fixed = band.amountPerMonth ?? fixed;
  }
  return Math.max(0, mulRate(base, rateBp) + fixed);
}

function contributionLine(
  id: string,
  name: string,
  base: Cents,
  personalBp: number,
  companyBp: number,
  personalFixed = 0,
  companyFixed = 0,
  kind: ContributionLine['kind'] = 'social',
  note?: string,
): ContributionLine {
  return {
    id,
    name,
    base,
    personalBp,
    companyBp,
    personalFixed,
    companyFixed,
    personal: Math.max(0, mulRate(base, personalBp) + personalFixed),
    company: Math.max(0, mulRate(base, companyBp) + companyFixed),
    kind,
    note,
  };
}

export function calculateContributions(
  input: PayrollInput,
  city: CityRules,
): {
  lines: ContributionLine[];
  medicalTier: MedicalTier;
  socialRaw: Cents;
  housingRaw: Cents;
} {
  const basicMonthlyRaw = input.salaryStructure === 'split'
    ? Math.max(0, input.basicSalary ?? 0)
    : Math.max(0, input.salary);
  const socialRaw = input.socialBaseMode === 'custom' && input.customSocialBase != null
    ? Math.max(0, input.customSocialBase)
    : input.socialBaseMode === 'basic'
      ? basicMonthlyRaw
      : Math.max(0, input.salary);
  const annualPackage = Math.max(0, input.salary) * 12 + Math.max(0, input.bonus);
  const annualMonthlyAverage = Math.round(annualPackage / 12);
  const housingRaw = input.housingFundBaseMode === 'custom' && input.customHousingFundBase != null
    ? Math.max(0, input.customHousingFundBase)
    : input.housingFundBaseMode === 'basic'
      ? basicMonthlyRaw
      : input.housingFundBaseMode === 'annual'
        ? annualMonthlyAverage
        : Math.max(0, input.salary);

  const socialBase = clampBase(socialRaw, city.socialBase);
  const housingBase = clampBase(housingRaw, city.housingFundBase);
  const medicalTier = getMedicalTier(city, input.medicalTierId);
  const active = socialRaw > 0;

  const pensionBase = clampBase(socialRaw, city.pension.base ?? city.socialBase);
  const medicalBase = clampBase(socialRaw, medicalTier.base ?? city.socialBase);
  const unemploymentBase = clampBase(socialRaw, city.unemployment.base ?? city.socialBase);
  const injuryBase = clampBase(socialRaw, city.injury.base ?? city.socialBase);
  const maternityBase = city.maternity
    ? clampBase(socialRaw, city.maternity.base ?? city.socialBase)
    : 0;

  const lines: ContributionLine[] = [
    contributionLine('pension', '养老保险', pensionBase, city.pension.personalBp, city.pension.companyBp, city.pension.personalFixed, city.pension.companyFixed),
    contributionLine('medical', '医疗保险', medicalBase, medicalTier.personalBp, medicalTier.companyBp),
    contributionLine('unemployment', '失业保险', unemploymentBase, city.unemployment.personalBp, city.unemployment.companyBp, city.unemployment.personalFixed, city.unemployment.companyFixed),
    contributionLine('injury', '工伤保险', injuryBase, city.injury.personalBp, city.injury.companyBp, city.injury.personalFixed, city.injury.companyFixed),
  ];

  if (city.maternity) {
    lines.push(contributionLine('maternity', '生育保险', maternityBase, city.maternity.personalBp, city.maternity.companyBp, city.maternity.personalFixed, city.maternity.companyFixed));
  }

  if (active && city.criticalIllness && ((city.criticalIllness.personalFixed ?? 0) > 0 || (city.criticalIllness.companyFixed ?? 0) > 0)) {
    lines.push(contributionLine(
      'criticalIllness',
      city.criticalIllness.name ?? '大病医疗',
      0,
      0,
      0,
      city.criticalIllness.personalFixed ?? 0,
      city.criticalIllness.companyFixed ?? 0,
      'extra',
      '固定金额，不随基数变化',
    ));
  }

  for (const extra of active ? (city.extraItems ?? []) : []) {
    lines.push(contributionLine(
      extra.id,
      extra.name,
      socialBase,
      extra.personalBp ?? 0,
      extra.companyBp ?? 0,
      extra.personalFixed ?? 0,
      extra.companyFixed ?? 0,
      'extra',
    ));
  }

  const hfPersonalBp = input.housingFund.personalBp + (input.housingFund.useSupplementary ? input.housingFund.supplementaryBp : 0);
  const hfCompanyBp = input.housingFund.companyBp + (input.housingFund.useSupplementary ? input.housingFund.supplementaryBp : 0);
  lines.push(
    contributionLine(
      'housingFund',
      input.housingFund.useSupplementary ? '住房公积金（含补充）' : '住房公积金',
      housingBase,
      hfPersonalBp,
      hfCompanyBp,
      0,
      0,
      'housingFund',
    ),
  );

  return { lines, medicalTier, socialRaw, housingRaw };
}

export function getSpecialDeductionMonthly(
  detail: DeductionDetail,
  mode: 'detail' | 'total',
  total?: Cents,
): Cents {
  if (mode === 'total') return Math.max(0, total ?? 0);

  const children = Math.max(0, detail.childrenEducation.count) * yuan(2_000) * detail.childrenEducation.share;
  const infant = Math.max(0, detail.infantCare.count) * yuan(2_000) * detail.infantCare.share;
  const continuing = detail.continuingEducation === 'degree'
    ? yuan(400)
    : detail.continuingEducation === 'certificate'
      ? yuan(300)
      : 0;
  const loan = detail.housingLoan.enabled ? yuan(1_000) * detail.housingLoan.share : 0;
  const rent = detail.housingRent.enabled ? Math.max(0, detail.housingRent.monthly) : 0;
  const elderly = detail.elderlySupport.onlyChild
    ? yuan(3_000)
    : Math.min(yuan(1_500), Math.max(0, detail.elderlySupport.monthly));
  const other = Math.max(0, detail.otherMonthly);

  return Math.round(children + infant + continuing + loan + rent + elderly + other);
}

export function getPersonalPensionMonthly(input: PayrollInput): Cents {
  if (!input.personalPension?.enabled) return 0;
  return Math.min(yuan(1_000), Math.max(0, input.personalPension.monthly));
}

export function sumLines(lines: ContributionLine[], field: 'personal' | 'company'): Cents {
  return lines.reduce((sum, line) => sum + line[field], 0);
}

export function socialLines(lines: ContributionLine[]): ContributionLine[] {
  return lines.filter((line) => line.kind !== 'housingFund');
}

export function housingFundLine(lines: ContributionLine[]): ContributionLine | undefined {
  return lines.find((line) => line.kind === 'housingFund');
}
