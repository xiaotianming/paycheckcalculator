import { formatCents, formatNumber } from '../../domain/money';
import type { AnnualSummary } from '../../domain/types';

export function HourlyCards({ annual }: { annual: AnnualSummary }) {
  const hourly = annual.hourly;
  if (!hourly) {
    return (
      <p className="hint">
        请填写大于 0 的每天工作时长和每月计薪天数，才能计算单位时薪。
      </p>
    );
  }

  const cards = [
    { label: '税前时薪（总月薪）', value: hourly.preTax, sub: '按月度税前总收入折算' },
    { label: '基本工资时薪', value: hourly.basic, sub: '按基本工资折算；未拆分时等于总月薪' },
    { label: '税后时薪（月均）', value: hourly.net, sub: '按年度税后现金 ÷ 12 折算' },
    { label: '月度计薪工时', value: null, sub: '每天工作时长 × 每月计薪天数' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map((card) => (
        <div key={card.label} className="card-soft p-3">
          <div className="hint">{card.label}</div>
          <div className="num mt-1 text-lg font-bold">
            {card.value == null ? `${formatNumber(hourly.monthlyHours, 2)} 小时` : `${formatCents(card.value)}/小时`}
          </div>
          <div className="hint mt-1">{card.sub}</div>
        </div>
      ))}
    </div>
  );
}
