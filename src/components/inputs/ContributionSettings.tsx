import { CurrencyInput } from '../common/CurrencyInput';
import { Field } from '../common/Field';
import { PercentInput } from '../common/PercentInput';
import { formatBp } from '../../domain/money';
import type { CityOverride, CityRules, PayrollInput } from '../../domain/types';
import { CityOverridePanel } from './CityOverridePanel';

interface Props {
  input: PayrollInput;
  city: CityRules;
  override?: CityOverride;
  onChange: (patch: Partial<PayrollInput>) => void;
  onOverrideChange: (patch: CityOverride) => void;
  onOverrideReset: () => void;
}

export function ContributionSettings({ input, city, override, onChange, onOverrideChange, onOverrideReset }: Props) {
  const tier = city.medical.tiers.find((item) => item.id === input.medicalTierId)
    ?? city.medical.tiers.find((item) => item.id === city.medical.defaultTierId)
    ?? city.medical.tiers[0];

  return (
    <div className="space-y-4">
      {input.housingFundBaseMode === 'annual' ? (
        <p className="hint">
          公积金基数按“全年总薪酬”折算：月度基数 =（12 个月税前工资 + 年终奖）÷ 12，再按城市上下限 clamp。实际公积金基数通常按上年度月均工资核定，此口径仅用于测算。
        </p>
      ) : null}

      {input.salaryStructure === 'split' ? (
        <p className="hint">
          当前工资已拆分：选择“按基本工资”时，社保/公积金以基本工资为缴费基数（税后与个税仍按基本+绩效合计计算）；选择“按总月薪”则按基本+绩效合计作为基数。
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Field label="社保基数模式">
          <select
            className="input select text-sm"
            value={input.socialBaseMode}
            onChange={(event) => onChange({ socialBaseMode: event.target.value as 'salary' | 'basic' | 'custom' })}
          >
            <option value="salary">按总月薪</option>
            {input.salaryStructure === 'split' ? <option value="basic">按基本工资</option> : null}
            <option value="annual">按全年总薪酬（含年终奖）</option>
            <option value="custom">手动指定</option>
          </select>
        </Field>
        <Field label="公积金基数模式">
          <select
            className="input select text-sm"
            value={input.housingFundBaseMode}
            onChange={(event) => onChange({ housingFundBaseMode: event.target.value as 'salary' | 'basic' | 'annual' | 'custom' })}
          >
            <option value="salary">按总月薪</option>
            {input.salaryStructure === 'split' ? <option value="basic">按基本工资</option> : null}
            <option value="annual">按全年总薪酬（含年终奖）</option>
            <option value="custom">手动指定</option>
          </select>
        </Field>
      </div>

      {input.socialBaseMode === 'custom' ? (
        <Field label="手动社保基数" hint={`会按 ${city.socialBase.floor / 100}–${city.socialBase.ceil / 100} 元 clamp`}>
          <CurrencyInput
            value={input.customSocialBase ?? input.salary}
            onChange={(customSocialBase) => onChange({ customSocialBase })}
            ariaLabel="手动社保基数"
          />
        </Field>
      ) : null}

      {input.housingFundBaseMode === 'custom' ? (
        <Field label="手动公积金基数" hint={`会按 ${city.housingFundBase.floor / 100}–${city.housingFundBase.ceil / 100} 元 clamp`}>
          <CurrencyInput
            value={input.customHousingFundBase ?? input.salary}
            onChange={(customHousingFundBase) => onChange({ customHousingFundBase })}
            ariaLabel="手动公积金基数"
          />
        </Field>
      ) : null}

      {city.medical.tiers.length > 1 ? (
        <Field label="医保档次">
          <select
            className="input select text-sm"
            value={tier.id}
            onChange={(event) => onChange({ medicalTierId: event.target.value })}
          >
            {city.medical.tiers.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </Field>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Field label={`公积金 个人（${city.housingFund.minBp / 100}%–${city.housingFund.maxBp / 100}%）`}>
          <PercentInput
            value={input.housingFund.personalBp}
            onChange={(personalBp) => onChange({ housingFund: { ...input.housingFund, personalBp } })}
            min={city.housingFund.minBp / 100}
            max={city.housingFund.maxBp / 100}
            ariaLabel="公积金个人比例"
          />
        </Field>
        <Field label={`公积金 单位（${city.housingFund.minBp / 100}%–${city.housingFund.maxBp / 100}%）`}>
          <PercentInput
            value={input.housingFund.companyBp}
            onChange={(companyBp) => onChange({ housingFund: { ...input.housingFund, companyBp } })}
            min={city.housingFund.minBp / 100}
            max={city.housingFund.maxBp / 100}
            ariaLabel="公积金单位比例"
          />
        </Field>
      </div>

      {city.housingFund.supplementary ? (
        <div className="card-soft p-3">
          <label className="flex items-center justify-between gap-3 text-xs font-semibold">
            <span>补充公积金</span>
            <input
              type="checkbox"
              checked={input.housingFund.useSupplementary}
              onChange={(event) => onChange({ housingFund: { ...input.housingFund, useSupplementary: event.target.checked } })}
            />
          </label>
          {input.housingFund.useSupplementary ? (
            <div className="mt-2">
              <PercentInput
                value={input.housingFund.supplementaryBp}
                onChange={(supplementaryBp) => onChange({ housingFund: { ...input.housingFund, supplementaryBp } })}
                min={city.housingFund.supplementary.minBp / 100}
                max={city.housingFund.supplementary.maxBp / 100}
                ariaLabel="补充公积金比例"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="card-soft p-3">
        <div className="mb-2 text-xs font-bold">当前费率</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[0.72rem]" style={{ color: 'var(--text-muted)' }}>
          <div>养老：个人 {formatBp(city.pension.personalBp)} / 单位 {formatBp(city.pension.companyBp)}</div>
          <div>{tier.name}：个人 {formatBp(tier.personalBp)} / 单位 {formatBp(tier.companyBp)}</div>
          <div>失业：个人 {formatBp(city.unemployment.personalBp)} / 单位 {formatBp(city.unemployment.companyBp)}</div>
          <div>工伤：单位 {formatBp(city.injury.companyBp)}</div>
        </div>
      </div>

      <CityOverridePanel
        city={city}
        override={override}
        tierId={tier.id}
        onChange={onOverrideChange}
        onReset={onOverrideReset}
      />
    </div>
  );
}
