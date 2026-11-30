import { CurrencyInput } from '../common/CurrencyInput';
import { Field } from '../common/Field';
import { PercentInput } from '../common/PercentInput';
import type { CityOverride, CityRules } from '../../domain/types';

interface Props {
  city: CityRules;
  override?: CityOverride;
  tierId?: string;
  onChange: (patch: CityOverride) => void;
  onReset: () => void;
}

export function CityOverridePanel({ city, override, tierId, onChange, onReset }: Props) {
  const tier = city.medical.tiers.find((item) => item.id === tierId)
    ?? city.medical.tiers.find((item) => item.id === city.medical.defaultTierId)
    ?? city.medical.tiers[0];
  return (
    <details className="card-soft group p-3">
      <summary className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold">城市参数覆盖</div>
          <div className="hint mt-0.5">默认使用内置数据；可修正基数上下限和比例，修改会保存在本机。</div>
        </div>
        <span className="badge badge-muted">{override ? '已自定义' : '使用默认'}</span>
      </summary>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="社保基数下限">
          <CurrencyInput
            value={city.socialBase.floor}
            onChange={(floor) => onChange({ socialBase: { ...city.socialBase, floor } })}
            ariaLabel="社保基数下限"
          />
        </Field>
        <Field label="社保基数上限">
          <CurrencyInput
            value={city.socialBase.ceil}
            onChange={(ceil) => onChange({ socialBase: { ...city.socialBase, ceil } })}
            ariaLabel="社保基数上限"
          />
        </Field>
        <Field label="公积金基数下限">
          <CurrencyInput
            value={city.housingFundBase.floor}
            onChange={(floor) => onChange({ housingFundBase: { ...city.housingFundBase, floor } })}
            ariaLabel="公积金基数下限"
          />
        </Field>
        <Field label="公积金基数上限">
          <CurrencyInput
            value={city.housingFundBase.ceil}
            onChange={(ceil) => onChange({ housingFundBase: { ...city.housingFundBase, ceil } })}
            ariaLabel="公积金基数上限"
          />
        </Field>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="养老 个人">
          <PercentInput
            value={city.pension.personalBp}
            onChange={(personalBp) => onChange({ pension: { ...city.pension, personalBp } })}
            ariaLabel="养老个人比例"
          />
        </Field>
        <Field label="养老 单位">
          <PercentInput
            value={city.pension.companyBp}
            onChange={(companyBp) => onChange({ pension: { ...city.pension, companyBp } })}
            ariaLabel="养老单位比例"
          />
        </Field>
        <Field label={`${tier.name} 个人`}>
          <PercentInput
            value={tier.personalBp}
            onChange={(personalBp) => onChange({ medicalTiers: { [tier.id]: { personalBp } } })}
            ariaLabel="医保个人比例"
          />
        </Field>
        <Field label={`${tier.name} 单位`}>
          <PercentInput
            value={tier.companyBp}
            onChange={(companyBp) => onChange({ medicalTiers: { [tier.id]: { companyBp } } })}
            ariaLabel="医保单位比例"
          />
        </Field>
        <Field label="失业 个人">
          <PercentInput
            value={city.unemployment.personalBp}
            onChange={(personalBp) => onChange({ unemployment: { ...city.unemployment, personalBp } })}
            ariaLabel="失业个人比例"
          />
        </Field>
        <Field label="失业 单位">
          <PercentInput
            value={city.unemployment.companyBp}
            onChange={(companyBp) => onChange({ unemployment: { ...city.unemployment, companyBp } })}
            ariaLabel="失业单位比例"
          />
        </Field>
        <Field label="工伤 单位">
          <PercentInput
            value={city.injury.companyBp}
            onChange={(companyBp) => onChange({ injury: { ...city.injury, companyBp } })}
            ariaLabel="工伤单位比例"
          />
        </Field>
        <Field label="大病固定扣款（个人）">
          <CurrencyInput
            value={city.criticalIllness?.personalFixed ?? 0}
            onChange={(personalFixed) => onChange({ criticalIllness: { ...(city.criticalIllness ?? {}), personalFixed } })}
            ariaLabel="大病固定扣款"
          />
        </Field>
      </div>
      <div className="mt-4 flex justify-end">
        <button type="button" className="btn text-xs" onClick={onReset}>
          恢复该城市默认值
        </button>
      </div>
    </details>
  );
}
