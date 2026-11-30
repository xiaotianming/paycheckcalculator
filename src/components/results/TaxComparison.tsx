import { Badge } from '../common/Badge';
import { formatCents } from '../../domain/money';
import type { AnnualSummary } from '../../domain/types';

export function TaxComparison({ annual }: { annual: AnnualSummary }) {
  const { separate, combined, chosen, saving, separateAvailable } = annual.taxMethods;
  const rows = [
    {
      id: 'separate' as const,
      name: '年终奖单独计税',
      result: separate,
      note: '按奖金总额定档，不并入年度综合所得',
    },
    {
      id: 'combined' as const,
      name: '并入综合所得',
      result: combined,
      note: '奖金与工资合并，可能用足低税率档',
    },
  ];

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.id}
            className="card-soft p-3"
            style={chosen === row.id ? { borderColor: 'var(--primary)', background: 'var(--primary-soft)' } : undefined}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold">{row.name}</div>
              {row.id === 'separate' && !separateAvailable ? <Badge tone="danger">政策已到期</Badge> : chosen === row.id ? <Badge tone="positive">已采用</Badge> : null}
            </div>
            <div className="num mt-2 text-lg font-bold">{formatCents(row.result.totalTax)}</div>
            <div className="hint mt-0.5">总税额；奖金税额 {formatCents(row.result.bonusTax)}</div>
            <div className="hint mt-1">税后现金 {formatCents(row.result.netCash)}</div>
            <div className="hint mt-1">{row.id === 'separate' && !separateAvailable ? '2028 年起单独计税不可用，仅作对比参考。' : row.note}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
        <span>两种方式税额差</span>
        <span className="num font-semibold" style={{ color: saving > 0 ? 'var(--positive)' : 'var(--text-muted)' }}>
          {formatCents(saving)}
        </span>
      </div>
    </div>
  );
}
