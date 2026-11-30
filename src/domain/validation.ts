import type { BaseLimit, CityDataFile, CityRules, PayrollInput } from './types';

export function validateBaseLimit(limit: BaseLimit, label: string): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(limit.floor) || limit.floor < 0) errors.push(`${label}下限必须 ≥ 0`);
  if (!Number.isFinite(limit.ceil) || limit.ceil < 0) errors.push(`${label}上限必须 ≥ 0`);
  if (limit.floor > limit.ceil) errors.push(`${label}下限不能大于上限`);
  return errors;
}

export function validateCity(city: CityRules): string[] {
  const errors: string[] = [];
  if (!city.id) errors.push('城市 ID 不能为空');
  if (!city.name) errors.push(`${city.id} 缺少城市名称`);
  errors.push(...validateBaseLimit(city.socialBase, `${city.name}社保基数`));
  errors.push(...validateBaseLimit(city.housingFundBase, `${city.name}公积金基数`));
  const allRules = [
    city.pension,
    city.unemployment,
    city.injury,
    city.maternity,
    ...city.medical.tiers,
  ].filter(Boolean);
  for (const rule of allRules) {
    if (!rule) continue;
    const personal = 'personalBp' in rule ? rule.personalBp : 0;
    const company = 'companyBp' in rule ? rule.companyBp : 0;
    if (personal < 0 || personal > 10000) errors.push(`${city.name} 存在非法个人费率`);
    if (company < 0 || company > 10000) errors.push(`${city.name} 存在非法单位费率`);
  }
  if (!city.medical.tiers.some((tier) => tier.id === city.medical.defaultTierId)) {
    errors.push(`${city.name} 默认医保档次不存在`);
  }
  if (city.housingFund.minBp > city.housingFund.maxBp) errors.push(`${city.name} 公积金比例范围非法`);
  if (city.housingFund.personalBp < city.housingFund.minBp || city.housingFund.personalBp > city.housingFund.maxBp) {
    errors.push(`${city.name} 公积金默认个人比例超出范围`);
  }
  if (city.housingFund.companyBp < city.housingFund.minBp || city.housingFund.companyBp > city.housingFund.maxBp) {
    errors.push(`${city.name} 公积金默认公司比例超出范围`);
  }
  if (city.housingFund.ratesMustMatch && city.housingFund.personalBp !== city.housingFund.companyBp) {
    errors.push(`${city.name} 公积金个人/公司默认比例不一致`);
  }
  if (city.sources.length === 0) errors.push(`${city.name} 缺少数据来源`);
  for (const source of city.sources) {
    if (!source.url) errors.push(`${city.name} 数据来源缺少 URL`);
  }
  if (city.medical.tiers.some((tier) => tier.personalAccount.type === 'rate' && (tier.personalAccount.rateBp ?? 0) > tier.personalBp + 50)) {
    errors.push(`${city.name} 医保个人账户入账比例明显超过个人医保缴费比例，需人工复核`);
  }
  return errors;
}

export function validateCityData(file: CityDataFile): string[] {
  const errors: string[] = [];
  if (file.cities.length !== 20) errors.push(`城市数量应为 20，实际为 ${file.cities.length}`);
  const ids = new Set<string>();
  for (const city of file.cities) {
    if (ids.has(city.id)) errors.push(`城市 ID 重复：${city.id}`);
    ids.add(city.id);
    errors.push(...validateCity(city));
  }
  if (!ids.has('changsha')) errors.push('缺少长沙（用户要求必选城市）');
  return errors;
}

export function validateInput(input: PayrollInput): string[] {
  const errors: string[] = [];
  if (input.salary < 0) errors.push('税前月薪不能为负数');
  if (input.bonus < 0) errors.push('年终奖不能为负数');
  if (input.bonusMonth < 1 || input.bonusMonth > 12) errors.push('年终奖发放月份必须在 1–12 之间');
  if (input.socialBaseMode === 'custom' && (input.customSocialBase ?? 0) < 0) errors.push('手动社保基数不能为负数');
  if (input.housingFundBaseMode === 'custom' && (input.customHousingFundBase ?? 0) < 0) errors.push('手动公积金基数不能为负数');
  if (!Number.isFinite(input.dailyWorkHours) || input.dailyWorkHours <= 0 || input.dailyWorkHours > 24) errors.push('每天工作时长必须在 0–24 小时之间');
  if (!Number.isFinite(input.monthlyWorkDays) || input.monthlyWorkDays <= 0 || input.monthlyWorkDays > 31) errors.push('每月计薪天数必须在 0–31 天之间');
  if (input.housingFund.personalBp < 0 || input.housingFund.personalBp > 10000) errors.push('公积金个人比例非法');
  if (input.housingFund.companyBp < 0 || input.housingFund.companyBp > 10000) errors.push('公积金公司比例非法');
  return errors;
}
