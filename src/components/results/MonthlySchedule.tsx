import { formatCents } from '../../domain/money';
import type { MonthlyRow } from '../../domain/types';

export function MonthlySchedule({ rows, bonusMonth }: { rows: MonthlyRow[]; bonusMonth: number }) {
  const totalNet = rows.reduce((sum, row) => sum + row.netCash, 0);
  const totalTax = rows.reduce((sum, row) => sum + row.taxWithheld + row.bonusTaxSeparate, 0);
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>月份</th>
            <th>税前工资</th>
            <th>年终奖</th>
            <th>个人五险一金</th>
            <th>个税</th>
            <th>到手现金</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const tax = row.taxWithheld + row.bonusTaxSeparate;
            return (
              <tr key={row.month} style={row.month === bonusMonth ? { background: 'var(--accent-soft)' } : undefined}>
                <td>
                  <span className="font-semibold">{row.month} 月</span>
                  {row.month === bonusMonth ? <span className="badge badge-accent ml-1">奖金</span> : null}
                </td>
                <td>{formatCents(row.grossSalary)}</td>
                <td>{row.bonus > 0 ? formatCents(row.bonus) : '—'}</td>
                <td>{formatCents(row.personalContributions)}</td>
                <td title={`工资预扣 ${formatCents(row.taxWithheld)}${row.bonusTaxSeparate > 0 ? ` / 奖金税 ${formatCents(row.bonusTaxSeparate)}` : ''}`}>
                  {formatCents(tax)}
                </td>
                <td className="font-semibold" style={{ color: row.netCash < 0 ? 'var(--danger)' : 'var(--text)' }}>{formatCents(row.netCash)}</td>
              </tr>
            );
          })}
          <tr style={{ fontWeight: 700, background: 'var(--surface-subtle)' }}>
            <td>合计</td>
            <td>{formatCents(rows.reduce((sum, row) => sum + row.grossSalary, 0))}</td>
            <td>{formatCents(rows.reduce((sum, row) => sum + row.bonus, 0))}</td>
            <td>{formatCents(rows.reduce((sum, row) => sum + row.personalContributions, 0))}</td>
            <td>{formatCents(totalTax)}</td>
            <td style={{ color: 'var(--primary)' }}>{formatCents(totalNet)}</td>
          </tr>
        </tbody>
      </table>
      <div className="px-3 py-2 text-[0.68rem]" style={{ color: 'var(--text-faint)' }}>
        本表按累计预扣法逐月计算；个税为工资预扣与奖金税合计。年终奖月到手会明显高于其他月份。
      </div>
    </div>
  );
}
