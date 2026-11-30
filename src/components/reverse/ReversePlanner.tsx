import { useDeferredValue, useMemo, useState } from 'react';
import { Badge } from '../common/Badge';
import { CurrencyInput } from '../common/CurrencyInput';
import { Field } from '../common/Field';
import { formatCents, formatCentsRounded, formatMonths } from '../../domain/money';
import { reversePayroll } from '../../domain/reverse';
import type { CityRules, PayrollInput, PayrollResult, ReverseConstraint, ReverseResult } from '../../domain/types';

interface Props {
  input: PayrollInput;
  city: CityRules;
  payroll: PayrollResult;
  onApply: (salary: number, bonus: number) => void;
}

type ConstraintType = ReverseConstraint['type'];

export function ReversePlanner({ input, city, payroll, onApply }: Props) {
  const [target, setTarget] = useState(() => Math.max(1, Math.round(payroll.annual.netCash * 1.08)));
  const [targetPeriod, setTargetPeriod] = useState<'annual' | 'monthly'>('annual');
  const [constraintType, setConstraintType] = useState<ConstraintType>('bonusMonths');
  const [fixedBonus, setFixedBonus] = useState(() => input.bonus);
  const [bonusMonths, setBonusMonths] = useState(3);
  const [fixedSalary, setFixedSalary] = useState(() => input.salary);
  const [minBonusMonths, setMinBonusMonths] = useState(0);
  const [maxBonusMonths, setMaxBonusMonths] = useState(6);
  const [objective, setObjective] = useState<'minGross' | 'minTax' | 'maxAccounts'>('minGross');

  const deferredTarget = useDeferredValue(target);

  const constraint: ReverseConstraint = useMemo(() => {
    if (constraintType === 'fixedBonus') return { type: 'fixedBonus', bonus: fixedBonus };
    if (constraintType === 'fixedSalary') return { type: 'fixedSalary', salary: fixedSalary };
    if (constraintType === 'bonusMonths') return { type: 'bonusMonths', months: bonusMonths };
    return { type: 'optimize', minBonusMonths, maxBonusMonths, objective };
  }, [constraintType, fixedBonus, fixedSalary, bonusMonths, minBonusMonths, maxBonusMonths, objective]);

  const result: ReverseResult = useMemo(
    () => reversePayroll({ targetAnnualNet: deferredTarget, targetPeriod, constraint }, input, city),
    [deferredTarget, targetPeriod, constraint, input, city],
  );

  const statusBadge = result.status === 'ok'
    ? <Badge tone="positive">精确达到</Badge>
    : result.status === 'approx'
      ? <Badge tone="accent">近似达到</Badge>
      : <Badge tone="danger">不可达</Badge>;

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">反算规划</h2>
            <p className="hint mt-1">目标口径：税后现金（不含公积金/医保/养老个人账户）。</p>
            {input.salaryStructure === 'split' ? (
              <p className="hint mt-1">当前为“基本工资 + 绩效工资”结构；反算改变总月薪时按当前基本/绩效比例同步调整，缴费基数仍按所选模式计算。</p>
            ) : null}
          </div>
          {statusBadge}
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label={`目标${targetPeriod === 'annual' ? '年度' : '月均'}税后现金`}>
            <div className="flex gap-2">
              <CurrencyInput
                value={target}
                onChange={setTarget}
                ariaLabel="目标税后现金"
                className="min-w-0 flex-1"
              />
              <select
                className="input select text-xs" style={{ width: '5.5rem', flex: '0 0 5.5rem' }}
                value={targetPeriod}
                onChange={(event) => setTargetPeriod(event.target.value as 'annual' | 'monthly')}
              >
                <option value="annual">年度</option>
                <option value="monthly">月均</option>
              </select>
            </div>
          </Field>
          <Field label="工资 / 年终奖约束">
            <select
              className="input select text-sm"
              value={constraintType}
              onChange={(event) => setConstraintType(event.target.value as ConstraintType)}
            >
              <option value="bonusMonths">年终奖 = N 个月月薪</option>
              <option value="fixedBonus">年终奖固定</option>
              <option value="fixedSalary">月薪固定</option>
              <option value="optimize">智能拆分</option>
            </select>
          </Field>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {constraintType === 'fixedBonus' ? (
            <Field label="固定年终奖">
              <CurrencyInput value={fixedBonus} onChange={setFixedBonus} ariaLabel="固定年终奖" />
            </Field>
          ) : null}
          {constraintType === 'bonusMonths' ? (
            <Field label="年终奖月数">
              <input
                className="input num text-sm"
                type="number"
                min={0}
                max={24}
                step={0.5}
                value={bonusMonths}
                onChange={(event) => setBonusMonths(Math.min(24, Math.max(0, Number(event.target.value))))}
              />
            </Field>
          ) : null}
          {constraintType === 'fixedSalary' ? (
            <Field label="固定税前月薪">
              <CurrencyInput value={fixedSalary} onChange={setFixedSalary} ariaLabel="固定税前月薪" />
            </Field>
          ) : null}
          {constraintType === 'optimize' ? (
            <>
              <Field label="年终奖月数范围">
                <div className="flex items-center gap-2">
                  <input
                    className="input num text-sm"
                    type="number"
                    min={0}
                    max={24}
                    value={minBonusMonths}
                    onChange={(event) => setMinBonusMonths(Math.min(maxBonusMonths, Math.max(0, Number(event.target.value))))}
                  />
                  <span className="hint">至</span>
                  <input
                    className="input num text-sm"
                    type="number"
                    min={0}
                    max={24}
                    value={maxBonusMonths}
                    onChange={(event) => setMaxBonusMonths(Math.max(minBonusMonths, Math.min(24, Number(event.target.value))))}
                  />
                </div>
              </Field>
              <Field label="优化目标" hint="现金导向可能减少五险一金账户积累；长期保障可选账户最大化。">
                <select className="input select text-sm" value={objective} onChange={(event) => setObjective(event.target.value as typeof objective)}>
                  <option value="minGross">税前总包最低（现金导向）</option>
                  <option value="minTax">个税最低</option>
                  <option value="maxAccounts">账户最大化（长期保障）</option>
                </select>
              </Field>
            </>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="kpi">
          <div className="kpi-label">建议税前月薪</div>
          <div className="kpi-value">{formatCentsRounded(result.salary)}</div>
          <div className="kpi-sub">年终奖 {formatCentsRounded(result.bonus)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">年终奖月数</div>
          <div className="kpi-value">{formatMonths(result.bonusMonths)}</div>
          <div className="kpi-sub">税前总包 {formatCentsRounded(result.grossIncome)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">年度个税</div>
          <div className="kpi-value" style={{ color: 'var(--accent)' }}>{formatCentsRounded(result.tax)}</div>
          <div className="kpi-sub">个人五险一金 {formatCentsRounded(result.personalContributions)}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">实际税后现金</div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>{formatCentsRounded(result.netCash)}</div>
          <div className="kpi-sub">与目标差 {formatCents(result.difference)}</div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">综合收益</h3>
            <p className="hint mt-0.5">税后现金 + 公积金 + 医保/养老个人账户 + 个人养老金；账户资金有使用限制。</p>
          </div>
          <div className="text-right">
            <div className="num text-xl font-bold">{formatCentsRounded(result.comprehensiveIncome)}</div>
            <button
              type="button"
              className="btn btn-primary mt-2 text-xs"
              onClick={() => onApply(result.salary, result.bonus)}
              disabled={result.status === 'unreachable'}
            >
              载入正向计算
            </button>
          </div>
        </div>
      </div>

      {result.warnings.length > 0 ? (
        <div className="space-y-2">
          {result.warnings.map((warning, index) => (
            <div key={`${warning.code}-${index}`} className="warning-item" data-severity={warning.severity}>
              {warning.message}
            </div>
          ))}
        </div>
      ) : null}

      {constraintType === 'optimize' && objective === 'minGross' && result.bonusMonths > 6 ? (
        <div className="warning-item" data-severity="info">
          当前为“税前总包最低”的现金导向方案，年终奖占比较高，可能减少公积金/养老/医保个人账户积累；可切换“账户最大化”比较。
        </div>
      ) : null}

      {result.alternatives.length > 1 ? (
        <div className="card p-5">
          <h3 className="text-sm font-bold">可行拆分方案</h3>
          <p className="hint mt-1">按优化目标排序；税前总包、个税和账户积累会随工资/年终奖结构变化。</p>
          <div className="table-wrap mt-3">
            <table className="data-table">
              <thead>
                <tr>
                  <th>年终奖月数</th>
                  <th>税前月薪</th>
                  <th>年终奖</th>
                  <th>税前总包</th>
                  <th>个税</th>
                  <th>税后现金</th>
                  <th>综合收益</th>
                </tr>
              </thead>
              <tbody>
                {result.alternatives.map((scenario) => (
                  <tr key={`${scenario.salary}-${scenario.bonus}`}>
                    <td>{formatMonths(scenario.bonusMonths)}</td>
                    <td>{formatCentsRounded(scenario.salary)}</td>
                    <td>{formatCentsRounded(scenario.bonus)}</td>
                    <td>{formatCentsRounded(scenario.grossIncome)}</td>
                    <td>{formatCentsRounded(scenario.tax)}</td>
                    <td className="font-semibold">{formatCentsRounded(scenario.netCash)}</td>
                    <td>{formatCentsRounded(scenario.comprehensiveIncome)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
