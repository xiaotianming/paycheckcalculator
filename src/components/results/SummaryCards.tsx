import { formatCentsRounded, formatBp } from '../../domain/money';
import type { AnnualSummary } from '../../domain/types';

export function SummaryCards({ annual }: { annual: AnnualSummary }) {
  const cards = [
    {
      label: '年度税后现金',
      value: formatCentsRounded(annual.netCash),
      sub: '工资 + 年终奖 − 五险一金 − 个税',
      tone: 'primary',
    },
    {
      label: '月均到手',
      value: formatCentsRounded(annual.netCashMonthlyAverage),
      sub: '年度到手 ÷ 12；实际月份有波动',
      tone: 'default',
    },
    {
      label: '年度个税',
      value: formatCentsRounded(annual.tax),
      sub: `有效税率 ${formatBp(annual.effectiveTaxRateBp)}`,
      tone: 'accent',
    },
    {
      label: '企业总成本',
      value: formatCentsRounded(annual.employerCost),
      sub: `含公司五险一金 ${formatCentsRounded(annual.employerContributions)}`,
      tone: 'default',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="kpi">
          <div className="kpi-label">{card.label}</div>
          <div className="kpi-value" style={card.tone === 'primary' ? { color: 'var(--primary)' } : card.tone === 'accent' ? { color: 'var(--accent)' } : undefined}>
            {card.value}
          </div>
          <div className="kpi-sub">{card.sub}</div>
        </div>
      ))}
    </div>
  );
}
