import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCentsRounded, formatNumber } from '../../domain/money';
import type { AnnualSummary, MonthlyRow } from '../../domain/types';

export function MonthlyChart({ rows, bonusMonth }: { rows: MonthlyRow[]; bonusMonth: number }) {
  const data = rows.map((row) => ({
    month: `${row.month}月`,
    net: row.netCash / 100,
    isBonus: row.month === bonusMonth,
  }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--text-faint)' }} axisLine={false} tickLine={false} interval={0} />
          <YAxis
            tick={{ fontSize: 10, fill: 'var(--text-faint)' }}
            axisLine={false}
            tickLine={false}
            width={54}
            tickFormatter={(value) => `${formatNumber(Number(value) / 10_000, 0)}万`}
          />
          <Tooltip
            cursor={{ fill: 'var(--surface-strong)' }}
            contentStyle={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              fontSize: 12,
              color: 'var(--text)',
            }}
            formatter={(value) => [`¥${formatNumber(Number(value), 0)}`, '到手现金']}
          />
          <Bar dataKey="net" radius={[5, 5, 0, 0]} maxBarSize={34}>
            {data.map((entry) => (
              <Cell key={entry.month} fill={entry.isBonus ? 'var(--accent)' : 'var(--primary)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncomeComposition({ annual }: { annual: AnnualSummary }) {
  const personalPensionCash = annual.personalPensionCash;
  const total = annual.grossIncome + annual.employerContributions;
  const segments = [
    { label: '到手现金', value: annual.netCash, color: 'var(--primary)' },
    { label: '个人五险一金', value: annual.personalContributions, color: 'var(--accent)' },
    { label: '个税', value: annual.tax, color: 'var(--danger)' },
    { label: '公司五险一金', value: annual.employerContributions, color: 'var(--text-faint)' },
    ...(personalPensionCash > 0 ? [{ label: '个人养老金', value: personalPensionCash, color: 'var(--primary-strong)' }] : []),
  ];
  return (
    <div className="space-y-3">
      <div className="flex h-4 w-full overflow-hidden rounded-full" style={{ background: 'var(--surface-strong)' }}>
        {segments.map((segment) => (
          <div
            key={segment.label}
            style={{ width: `${total > 0 ? (segment.value / total) * 100 : 0}%`, background: segment.color }}
            title={`${segment.label} ${formatCentsRounded(segment.value)}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 text-[0.7rem]" style={{ color: 'var(--text-muted)' }}>
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: segment.color }} />
            <span>{segment.label}</span>
            <span className="num ml-auto font-semibold">{formatCentsRounded(segment.value)}</span>
          </div>
        ))}
      </div>
      <p className="hint">
        合计为企业总成本（税前工资 + 年终奖 + 公司五险一金）{formatCentsRounded(total)}。
      </p>
    </div>
  );
}
