import { CurrencyInput } from '../common/CurrencyInput';
import { Field } from '../common/Field';
import { formatCentsRounded } from '../../domain/money';
import { getSpecialDeductionMonthly } from '../../domain/contributions';
import type { PayrollInput } from '../../domain/types';

interface Props {
  input: PayrollInput;
  onChange: (patch: Partial<PayrollInput>) => void;
}

const yuan = (value: number): number => value * 100;

export function DeductionInputs({ input, onChange }: Props) {
  const detail = input.deductionDetail;
  const total = getSpecialDeductionMonthly(detail, input.deductionMode, input.deductionTotal);

  function updateDetail(patch: Partial<PayrollInput['deductionDetail']>) {
    onChange({ deductionDetail: { ...detail, ...patch } });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg border p-0.5" style={{ borderColor: 'var(--border)' }}>
          {(['detail', 'total'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${input.deductionMode === mode ? 'btn-primary' : ''}`}
              style={input.deductionMode === mode ? undefined : { color: 'var(--text-muted)' }}
              onClick={() => onChange({ deductionMode: mode, ...(mode === 'total' ? { deductionTotal: total } : {}) })}
            >
              {mode === 'detail' ? '明细录入' : '直接填总额'}
            </button>
          ))}
        </div>
        <div className="text-right">
          <div className="hint">月度扣除合计</div>
          <div className="num text-sm font-bold">{formatCentsRounded(total)}</div>
        </div>
      </div>

      {input.deductionMode === 'total' ? (
        <Field label="月度专项附加扣除总额">
          <CurrencyInput
            value={input.deductionTotal ?? 0}
            onChange={(deductionTotal) => onChange({ deductionTotal })}
            ariaLabel="月度专项附加扣除总额"
          />
        </Field>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="子女教育（2000/孩/月）">
              <div className="flex gap-2">
                <select
                  className="input select text-sm"
                  value={detail.childrenEducation.count}
                  onChange={(event) => updateDetail({
                    childrenEducation: { ...detail.childrenEducation, count: Number(event.target.value) },
                  })}
                >
                  {[0, 1, 2, 3, 4].map((count) => <option key={count} value={count}>{count} 个</option>)}
                </select>
                <select
                  className="input select text-sm"
                  value={detail.childrenEducation.share}
                  onChange={(event) => updateDetail({
                    childrenEducation: { ...detail.childrenEducation, share: Number(event.target.value) as 1 | 0.5 },
                  })}
                >
                  <option value={1}>本人 100%</option>
                  <option value={0.5}>分摊 50%</option>
                </select>
              </div>
            </Field>
            <Field label="3 岁以下照护（2000/孩/月）">
              <div className="flex gap-2">
                <select
                  className="input select text-sm"
                  value={detail.infantCare.count}
                  onChange={(event) => updateDetail({
                    infantCare: { ...detail.infantCare, count: Number(event.target.value) },
                  })}
                >
                  {[0, 1, 2, 3].map((count) => <option key={count} value={count}>{count} 个</option>)}
                </select>
                <select
                  className="input select text-sm"
                  value={detail.infantCare.share}
                  onChange={(event) => updateDetail({
                    infantCare: { ...detail.infantCare, share: Number(event.target.value) as 1 | 0.5 },
                  })}
                >
                  <option value={1}>本人 100%</option>
                  <option value={0.5}>分摊 50%</option>
                </select>
              </div>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="继续教育">
              <select
                className="input select text-sm"
                value={detail.continuingEducation}
                onChange={(event) => updateDetail({
                  continuingEducation: event.target.value as 'none' | 'degree' | 'certificate',
                })}
              >
                <option value="none">无</option>
                <option value="degree">学历教育 400/月</option>
                <option value="certificate">职业资格 300/月</option>
              </select>
            </Field>
            <Field label="赡养老人">
              <div className="flex gap-2">
                <select
                  className="input select text-sm"
                  value={detail.elderlySupport.onlyChild ? 'yes' : 'no'}
                  onChange={(event) => updateDetail({
                    elderlySupport: {
                      ...detail.elderlySupport,
                      onlyChild: event.target.value === 'yes',
                      monthly: event.target.value === 'yes' ? yuan(3_000) : Math.min(yuan(1_500), detail.elderlySupport.monthly),
                    },
                  })}
                >
                  <option value="yes">独生子女 3000/月</option>
                  <option value="no">非独生（最多 1500）</option>
                </select>
                {!detail.elderlySupport.onlyChild ? (
                  <CurrencyInput
                    value={detail.elderlySupport.monthly}
                    onChange={(monthly) => updateDetail({
                      elderlySupport: { ...detail.elderlySupport, monthly: Math.min(yuan(1_500), monthly) },
                    })}
                    ariaLabel="赡养老人月度扣除"
                  />
                ) : null}
              </div>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="card-soft p-3">
              <label className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span>住房贷款利息 1000/月</span>
                <input
                  type="checkbox"
                  checked={detail.housingLoan.enabled}
                  onChange={(event) => updateDetail({ housingLoan: { ...detail.housingLoan, enabled: event.target.checked } })}
                />
              </label>
              {detail.housingLoan.enabled ? (
                <select
                  className="input select mt-2 text-sm"
                  value={detail.housingLoan.share}
                  onChange={(event) => updateDetail({ housingLoan: { ...detail.housingLoan, share: Number(event.target.value) as 1 | 0.5 } })}
                >
                  <option value={1}>本人 100%</option>
                  <option value={0.5}>分摊 50%</option>
                </select>
              ) : null}
            </div>
            <div className="card-soft p-3">
              <label className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span>住房租金</span>
                <input
                  type="checkbox"
                  checked={detail.housingRent.enabled}
                  onChange={(event) => updateDetail({ housingRent: { ...detail.housingRent, enabled: event.target.checked } })}
                />
              </label>
              {detail.housingRent.enabled ? (
                <div className="mt-2 flex gap-1.5">
                  {[1500, 1100, 800].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      className={`btn px-2 py-1 text-[0.68rem] ${detail.housingRent.monthly === yuan(amount) ? 'btn-primary' : ''}`}
                      onClick={() => updateDetail({ housingRent: { ...detail.housingRent, monthly: yuan(amount) } })}
                    >
                      {amount}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <Field label="其他月度扣除" hint="仅减少应纳税所得额，不从到手现金扣除">
            <CurrencyInput
              value={detail.otherMonthly}
              onChange={(otherMonthly) => updateDetail({ otherMonthly })}
              ariaLabel="其他月度扣除"
            />
          </Field>

        </div>
      )}

      <div className="card-soft p-3">
        <label className="flex items-center justify-between gap-2 text-xs font-semibold">
          <span>个人养老金（税前缴款，上限 1000/月）</span>
          <input
            type="checkbox"
            checked={input.personalPension?.enabled ?? false}
            onChange={(event) => onChange({
              personalPension: {
                ...(input.personalPension ?? { monthly: 0, deductFromCash: true }),
                enabled: event.target.checked,
              },
            })}
          />
        </label>
        {input.personalPension?.enabled ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <CurrencyInput
              value={input.personalPension.monthly}
              onChange={(monthly) => onChange({ personalPension: { ...input.personalPension!, monthly: Math.min(yuan(1_000), monthly) } })}
              ariaLabel="个人养老金月度缴款"
            />
            <label className="flex items-center gap-2 text-[0.7rem]" style={{ color: 'var(--text-muted)' }}>
              <input
                type="checkbox"
                checked={input.personalPension.deductFromCash}
                onChange={(event) => onChange({ personalPension: { ...input.personalPension!, deductFromCash: event.target.checked } })}
              />
              同时从到手现金扣除
            </label>
          </div>
        ) : null}
      </div>
    </div>
  );
}
