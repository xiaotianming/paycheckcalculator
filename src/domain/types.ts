export type Cents = number;
/** Basis points: 800 = 8%, 50 = 0.5% */
export type Bp = number;

export type Rounding = 'none' | 'yuan' | 'jiao';

export interface BaseLimit {
  floor: Cents;
  ceil: Cents;
  rounding?: Rounding;
}

export interface AccountRule {
  type: 'rate' | 'fixed' | 'ageBands' | 'none';
  rateBp?: Bp;
  amountPerMonth?: Cents;
  bands?: Array<{
    maxAge?: number;
    rateBp?: Bp;
    amountPerMonth?: Cents;
  }>;
  note?: string;
}

export interface MedicalTier {
  id: string;
  name: string;
  personalBp: Bp;
  companyBp: Bp;
  base?: BaseLimit;
  personalAccount: AccountRule;
}

export interface InsuranceRule {
  personalBp: Bp;
  companyBp: Bp;
  base?: BaseLimit;
  personalFixed?: Cents;
  companyFixed?: Cents;
}

export interface ExtraContribution {
  id: string;
  name: string;
  personalBp?: Bp;
  companyBp?: Bp;
  personalFixed?: Cents;
  companyFixed?: Cents;
}

export interface CityRules {
  id: string;
  name: string;
  province: string;
  effectiveFrom: string;
  effectiveTo?: string;
  insurancePeriodNote?: string;
  socialBase: BaseLimit;
  housingFundBase: BaseLimit;
  pension: InsuranceRule;
  medical: {
    tiers: MedicalTier[];
    defaultTierId: string;
  };
  unemployment: InsuranceRule;
  injury: InsuranceRule;
  maternity?: InsuranceRule;
  criticalIllness?: {
    personalFixed?: Cents;
    companyFixed?: Cents;
    name?: string;
  };
  extraItems?: ExtraContribution[];
  housingFund: {
    personalBp: Bp;
    companyBp: Bp;
    minBp: Bp;
    maxBp: Bp;
    ratesMustMatch?: boolean;
    supplementary?: {
      minBp: Bp;
      maxBp: Bp;
      defaultBp: Bp;
    };
  };
  rentDeductionMonthly?: Cents;
  sources: Array<{
    title: string;
    url: string;
    verifiedAt: string;
  }>;
  verification: 'official' | 'partial' | 'unverified';
  notes?: string[];
}

export interface CityDataFile {
  schemaVersion: 1;
  dataVersion: string;
  lastVerifiedAt: string;
  cities: CityRules[];
}

export interface CityOverride {
  socialBase?: BaseLimit;
  housingFundBase?: BaseLimit;
  pension?: Partial<InsuranceRule>;
  medicalTiers?: Record<string, Partial<MedicalTier>>;
  unemployment?: Partial<InsuranceRule>;
  injury?: Partial<InsuranceRule>;
  maternity?: Partial<InsuranceRule>;
  criticalIllness?: {
    personalFixed?: Cents;
    companyFixed?: Cents;
  };
  housingFund?: Partial<CityRules['housingFund']>;
}

export interface DeductionDetail {
  childrenEducation: { count: number; share: 1 | 0.5 };
  infantCare: { count: number; share: 1 | 0.5 };
  continuingEducation: 'none' | 'degree' | 'certificate';
  housingLoan: { enabled: boolean; share: 1 | 0.5 };
  housingRent: { enabled: boolean; monthly: Cents };
  elderlySupport: { onlyChild: boolean; monthly: Cents };
  otherMonthly: Cents;
}

export interface PayrollInput {
  cityId: string;
  payYear: number;
  incomeMode: 'monthly' | 'annual';
  salaryStructure: 'combined' | 'split';
  salary: Cents;                          // 月度税前总收入（基本+绩效）
  basicSalary?: Cents;                    // 月度基本工资
  performanceSalary?: Cents;              // 月度绩效工资
  bonus: Cents;
  bonusMonth: number;
  socialBaseMode: 'salary' | 'basic' | 'custom';
  customSocialBase?: Cents;
  housingFundBaseMode: 'salary' | 'basic' | 'annual' | 'custom';
  dailyWorkHours: number;                 // 每天工作时长（小时）
  monthlyWorkDays: number;                // 每月计薪天数，默认 21.75
  customHousingFundBase?: Cents;
  medicalTierId?: string;
  age?: number;
  overrides?: CityOverride;
  housingFund: {
    personalBp: Bp;
    companyBp: Bp;
    useSupplementary: boolean;
    supplementaryBp: Bp;
  };
  taxMethod: 'auto' | 'separate' | 'combined';
  deductionMode: 'detail' | 'total';
  deductionDetail: DeductionDetail;
  deductionTotal?: Cents;
  personalPension?: {
    enabled: boolean;
    monthly: Cents;
    deductFromCash: boolean;
  };
}

export interface ContributionLine {
  id: string;
  name: string;
  base: Cents;
  personalBp: Bp;
  companyBp: Bp;
  personalFixed: Cents;
  companyFixed: Cents;
  personal: Cents;
  company: Cents;
  kind: 'social' | 'housingFund' | 'extra';
  note?: string;
}

export interface MonthlyAccountCredits {
  pension: Cents;
  medical: Cents;
  housingFund: Cents;
  personalPension: Cents;
}

export interface MonthlyRow {
  month: number;
  grossSalary: Cents;
  bonus: Cents;
  gross: Cents;
  personalContributions: Cents;
  housingFundPersonal: Cents;
  specialDeduction: Cents;
  personalPensionCash: Cents;
  taxableCumulative: Cents;
  taxWithheld: Cents;
  bonusTaxSeparate: Cents;
  netCash: Cents;
  accounts: MonthlyAccountCredits;
}

export interface TaxMethodResult {
  bonusTax: Cents;
  totalTax: Cents;
  netCash: Cents;
}

export interface TaxMethodComparison {
  separate: TaxMethodResult;
  combined: TaxMethodResult;
  chosen: 'separate' | 'combined';
  separateAvailable: boolean;
  saving: Cents;
}

export interface Warning {
  code: string;
  severity: 'info' | 'warn' | 'error';
  message: string;
}

export interface HourlySummary {
  monthlyHours: number;
  preTax: Cents;                           // 分/小时
  basic: Cents;                            // 分/小时
  net: Cents;                              // 分/小时
}

export interface AnnualSummary {
  grossIncome: Cents;
  salaryIncome: Cents;
  bonus: Cents;
  personalContributions: Cents;
  housingFundPersonal: Cents;
  housingFundCompany: Cents;
  personalPensionCash: Cents;
  employerContributions: Cents;
  employerCost: Cents;
  tax: Cents;
  netCash: Cents;
  netCashMonthlyAverage: Cents;
  accounts: MonthlyAccountCredits;
  taxMethods: TaxMethodComparison;
  reconciliation: {
    withheld: Cents;
    liability: Cents;
    delta: Cents;
  };
  effectiveTaxRateBp: Bp;
  hourly: HourlySummary | null;
  warnings: Warning[];
}

export interface PayrollResult {
  annual: AnnualSummary;
  monthly: MonthlyRow[];
  contributions: ContributionLine[];
  medicalTier: MedicalTier;
  city: CityRules;
}

export type ReverseConstraint =
  | { type: 'fixedBonus'; bonus: Cents }
  | { type: 'bonusMonths'; months: number }
  | { type: 'fixedSalary'; salary: Cents }
  | {
      type: 'optimize';
      minBonusMonths: number;
      maxBonusMonths: number;
      objective: 'minGross' | 'minTax' | 'maxAccounts';
    };

export interface ReverseInput {
  targetAnnualNet: Cents;
  targetPeriod: 'annual' | 'monthly';
  constraint: ReverseConstraint;
}

export interface ReverseScenario {
  salary: Cents;
  bonus: Cents;
  bonusMonths: number;
  grossIncome: Cents;
  tax: Cents;
  netCash: Cents;
  comprehensiveIncome: Cents;
  status: 'ok' | 'approx';
}

export interface ReverseResult {
  status: 'ok' | 'unreachable' | 'approx';
  salary: Cents;
  bonus: Cents;
  bonusMonths: number;
  grossIncome: Cents;
  tax: Cents;
  personalContributions: Cents;
  netCash: Cents;
  comprehensiveIncome: Cents;
  difference: Cents;
  alternatives: ReverseScenario[];
  warnings: Warning[];
}
