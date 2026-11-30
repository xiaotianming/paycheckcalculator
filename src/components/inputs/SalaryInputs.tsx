import { CurrencyInput } from '../common/CurrencyInput';
import { Field } from '../common/Field';
import { formatCentsRounded } from '../../domain/money';
import type { PayrollInput } from '../../domain/types';

interface Props {
  input: PayrollInput;
  onChange: (patch: Partial<PayrollInput>) => void;
}

export function SalaryInputs({ input, onChange }: Props) {
  const split = input.salaryStructure === 'split';
  const annualMode = input.incomeMode === 'annual';
  const monthlyBasic = split ? Math.max(0, input.basicSalary ?? 0) : Math.max(0, input.salary);
  const monthlyPerformance = split ? Math.max(0, input.performanceSalary ?? 0) : 0;
  const monthlyTotal = split ? monthlyBasic + monthlyPerformance : Math.max(0, input.salary);
  const annualTotal = monthlyTotal * 12;

  function changeStructure(next: PayrollInput['salaryStructure']) {
    if (next === input.salaryStructure) return;
    if (next === 'split') {
      const basic = Math.max(0, input.salary);
      onChange({
        salaryStructure: 'split',
        basicSalary: basic,
        performanceSalary: 0,
        salary: basic,
        socialBaseMode: input.socialBaseMode === 'custom' ? 'custom' : 'basic',
        housingFundBaseMode: input.housingFundBaseMode === 'custom' ? 'custom' : 'basic',
      });
    } else {
      const total = monthlyTotal || Math.max(0, input.salary);
      onChange({
        salaryStructure: 'combined',
        salary: total,
        basicSalary: total,
        performanceSalary: 0,
        socialBaseMode: input.socialBaseMode === 'custom' ? 'custom' : 'salary',
        housingFundBaseMode: input.housingFundBaseMode === 'custom' ? 'custom' : 'salary',
      });
    }
  }

  function changeCombinedMonthly(value: number) {
    onChange({ salary: value, basicSalary: value, performanceSalary: 0 });
  }

  function changeCombinedAnnual(value: number) {
    const salary = Math.round(value / 12);
    onChange({ salary, basicSalary: salary, performanceSalary: 0 });
  }

  function changeBasicMonthly(value: number) {
    onChange({ basicSalary: value, salary: value + monthlyPerformance });
  }

  function changePerformanceMonthly(value: number) {
    onChange({ performanceSalary: value, salary: monthlyBasic + value });
  }

  function changeBasicAnnual(value: number) {
    const basic = Math.round(value / 12);
    onChange({ basicSalary: basic, salary: basic + monthlyPerformance });
  }

  function changePerformanceAnnual(value: number) {
    const performance = Math.round(value / 12);
    onChange({ performanceSalary: performance, salary: monthlyBasic + performance });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="label">收入录入方式</div>
          <div className="flex rounded-lg border p-0.5" style={{ borderColor: 'var(--border)', background: 'var(--surface-subtle)' }}>
            {(['monthly', 'annual'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold ${input.incomeMode === mode ? 'btn-primary' : ''}`}
                style={input.incomeMode === mode ? undefined : { color: 'var(--text-muted)' }}
                onClick={() => onChange({ incomeMode: mode })}
              >
                {mode === 'monthly' ? '按月' : '按税前年薪'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="label">工资构成</div>
          <div className="flex rounded-lg border p-0.5" style={{ borderColor: 'var(--border)', background: 'var(--surface-subtle)' }}>
            {(['combined', 'split'] as const).map((structure) => (
              <button
                key={structure}
                type="button"
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold ${input.salaryStructure === structure ? 'btn-primary' : ''}`}
                style={input.salaryStructure === structure ? undefined : { color: 'var(--text-muted)' }}
                onClick={() => changeStructure(structure)}
              >
                {structure === 'combined' ? '合并工资' : '基本 + 绩效'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {split ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={annualMode ? '年度基本工资' : '月度基本工资'}>
            <CurrencyInput
              value={annualMode ? monthlyBasic * 12 : monthlyBasic}
              onChange={annualMode ? changeBasicAnnual : changeBasicMonthly}
              ariaLabel={annualMode ? '年度基本工资' : '月度基本工资'}
            />
          </Field>
          <Field label={annualMode ? '年度绩效工资' : '月度绩效工资'}>
            <CurrencyInput
              value={annualMode ? monthlyPerformance * 12 : monthlyPerformance}
              onChange={annualMode ? changePerformanceAnnual : changePerformanceMonthly}
              ariaLabel={annualMode ? '年度绩效工资' : '月度绩效工资'}
            />
          </Field>
        </div>
      ) : (
        <Field label={annualMode ? '税前年薪（不含年终奖）' : '税前月薪'}>
          <CurrencyInput
            value={annualMode ? annualTotal : Math.max(0, input.salary)}
            onChange={annualMode ? changeCombinedAnnual : changeCombinedMonthly}
            ariaLabel={annualMode ? '税前年薪' : '税前月薪'}
            placeholder={annualMode ? '例如 240000' : '例如 20000'}
          />
        </Field>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div className="card-soft px-3 py-2">
          <div className="hint">折合税前月薪</div>
          <div className="num text-sm font-bold">{formatCentsRounded(monthlyTotal)}</div>
        </div>
        <div className="card-soft px-3 py-2">
          <div className="hint">税前年收入（不含年终奖）</div>
          <div className="num text-sm font-bold">{formatCentsRounded(annualTotal)}</div>
        </div>
      </div>

      {split ? (
        <div className="card-soft p-3 text-[0.72rem]" style={{ color: 'var(--text-muted)' }}>
          <div>
            社保基数：<strong style={{ color: 'var(--text)' }}>{input.socialBaseMode === 'basic' ? '按基本工资' : input.socialBaseMode === 'custom' ? '手动指定' : '按总月薪'}</strong>
            {' · '}
            公积金基数：<strong style={{ color: 'var(--text)' }}>{input.housingFundBaseMode === 'basic' ? '按基本工资' : input.housingFundBaseMode === 'annual' ? '按全年总薪酬' : input.housingFundBaseMode === 'custom' ? '手动指定' : '按总月薪'}</strong>
          </div>
          <div className="hint mt-1">
            选择“按基本工资”时，基本工资作为五险一金缴费基数（会按城市上下限 clamp），绩效工资仍计入总收入并参与个税；选择“按总月薪”时，基本+绩效合计作为缴费基数。
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Field label="年终奖">
          <CurrencyInput
            value={input.bonus}
            onChange={(bonus) => onChange({ bonus })}
            ariaLabel="年终奖"
            placeholder="例如 30000"
          />
        </Field>
        <Field label="年终奖发放月份">
          <select
            className="input select text-sm"
            value={input.bonusMonth}
            onChange={(event) => onChange({ bonusMonth: Number(event.target.value) })}
          >
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
              <option key={month} value={month}>{month} 月</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="每天工作时长（小时）" hint="用于计算单位时薪，例如 8 小时">
          <input
            className="input num text-sm"
            type="number"
            min={0}
            max={24}
            step={0.5}
            value={input.dailyWorkHours}
            onChange={(event) => onChange({ dailyWorkHours: Math.min(24, Math.max(0, Number(event.target.value) || 0)) })}
            aria-label="每天工作时长"
          />
        </Field>
        <Field label="每月计薪天数" hint="默认 21.75 天（法定月平均计薪天数）">
          <input
            className="input num text-sm"
            type="number"
            min={0}
            max={31}
            step={0.25}
            value={input.monthlyWorkDays}
            onChange={(event) => onChange({ monthlyWorkDays: Math.min(31, Math.max(0, Number(event.target.value) || 0)) })}
            aria-label="每月计薪天数"
          />
        </Field>
      </div>
      <p className="hint">
        单位时薪 = 月工资 ÷（每天工作小时 × 每月计薪天数）。默认 8 小时 × 21.75 天 = 174 小时/月。
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="hint">年终奖快捷（按月薪）：</span>
        {[0, 1, 2, 3, 6, 12].map((months) => (
          <button
            key={months}
            type="button"
            className="btn btn-ghost px-2 py-1 text-[0.7rem]"
            onClick={() => onChange({ bonus: Math.round(monthlyTotal * months) })}
          >
            {months === 0 ? '无' : `${months} 个月`}
          </button>
        ))}
      </div>

      {annualMode ? (
        <p className="hint">按年薪录入时，月薪 = 年薪 ÷ 12（四舍五入到分）；年终奖需单独填写，不计入此处年薪。</p>
      ) : null}
      <p className="hint">年收入合计：{formatCentsRounded(annualTotal)}（12 个月税前工资，不含年终奖 {formatCentsRounded(input.bonus)}）。</p>
    </div>
  );
}
