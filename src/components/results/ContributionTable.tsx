import { formatBp, formatCents } from '../../domain/money';
import type { ContributionLine } from '../../domain/types';

export function ContributionTable({ lines }: { lines: ContributionLine[] }) {
  const personalTotal = lines.reduce((sum, line) => sum + line.personal, 0);
  const companyTotal = lines.reduce((sum, line) => sum + line.company, 0);

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>项目</th>
            <th>基数</th>
            <th>个人比例</th>
            <th>个人月缴</th>
            <th>单位比例</th>
            <th>单位月缴</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const personalRate = line.personalBp === 0 && line.personalFixed > 0 ? '固定' : formatBp(line.personalBp);
            const companyRate = line.companyBp === 0 && line.companyFixed > 0 ? '固定' : formatBp(line.companyBp);
            return (
              <tr key={line.id}>
                <td>
                  <div className="font-semibold">{line.name}</div>
                  {line.note ? <div className="text-[0.65rem]" style={{ color: 'var(--text-faint)' }}>{line.note}</div> : null}
                </td>
                <td>{line.base > 0 ? formatCents(line.base) : '—'}</td>
                <td>{personalRate}</td>
                <td>{formatCents(line.personal)}</td>
                <td>{companyRate}</td>
                <td>{formatCents(line.company)}</td>
              </tr>
            );
          })}
          <tr style={{ fontWeight: 700, background: 'var(--surface-subtle)' }}>
            <td>合计</td>
            <td>—</td>
            <td>—</td>
            <td style={{ color: 'var(--primary)' }}>{formatCents(personalTotal)}</td>
            <td>—</td>
            <td style={{ color: 'var(--accent)' }}>{formatCents(companyTotal)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
