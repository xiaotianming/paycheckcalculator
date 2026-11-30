import { Field } from '../common/Field';
import type { PayrollInput } from '../../domain/types';

interface Props {
  input: PayrollInput;
  onChange: (patch: Partial<PayrollInput>) => void;
}

const methods: Array<{ id: PayrollInput['taxMethod']; label: string; hint: string }> = [
  { id: 'auto', label: '自动取低', hint: '比较单独/合并，选择总税额更低者' },
  { id: 'separate', label: '单独计税', hint: '年终奖单独按月度税率表计算' },
  { id: 'combined', label: '并入综合所得', hint: '年终奖计入发放月累计所得' },
];

export function TaxSettings({ input, onChange }: Props) {
  return (
    <div className="space-y-3">
      <Field label="计税年度">
        <select
          className="input select text-sm"
          value={input.payYear}
          onChange={(event) => onChange({ payYear: Number(event.target.value) })}
        >
          {[2026, 2027, 2028].map((year) => (
            <option key={year} value={year}>{year} 年</option>
          ))}
        </select>
      </Field>
      <div className="space-y-2">
        {methods.map((method) => (
          <label
            key={method.id}
            className="flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 transition-colors"
            style={{
              borderColor: input.taxMethod === method.id ? 'var(--primary)' : 'var(--border)',
              background: input.taxMethod === method.id ? 'var(--primary-soft)' : 'var(--surface-subtle)',
            }}
          >
            <input
              type="radio"
              name="tax-method"
              className="mt-0.5"
              checked={input.taxMethod === method.id}
              onChange={() => onChange({ taxMethod: method.id })}
            />
            <span>
              <span className="block text-xs font-bold">{method.label}</span>
              <span className="hint">{method.hint}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="hint">
        年终奖单独计税政策执行至 2027-12-31；2028 年及以后将强制并入综合所得。当前选择“{methods.find((item) => item.id === input.taxMethod)?.label}”。
      </p>
    </div>
  );
}
