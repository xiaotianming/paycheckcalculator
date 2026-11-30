import { useMemo, useState } from 'react';
import { CurrencyInput } from '../common/CurrencyInput';
import { formatCentsRounded } from '../../domain/money';
import {
  buildForwardMatrix,
  buildReverseMatrix,
  DEFAULT_BONUS_MONTHS,
  DEFAULT_SALARY_ROWS,
  DEFAULT_TARGET_ROWS,
} from '../../domain/matrix';
import type { CityRules, PayrollInput } from '../../domain/types';

interface Props {
  input: PayrollInput;
  city: CityRules;
  onApply: (salary: number, bonus: number) => void;
}

export function ScenarioMatrix({ input, city, onApply }: Props) {
  const [target, setTarget] = useState(() => 300_000 * 100);
  const [view, setView] = useState<'forward' | 'reverse'>('forward');

  const forward = useMemo(
    () => buildForwardMatrix(input, city, target, DEFAULT_SALARY_ROWS, DEFAULT_BONUS_MONTHS),
    [input, city, target],
  );
  const reverse = useMemo(
    () => buildReverseMatrix(input, city, DEFAULT_TARGET_ROWS, DEFAULT_BONUS_MONTHS),
    [input, city],
  );

  function downloadCsv() {
    const lines: string[] = [];
    if (view === 'forward') {
      lines.push(['税前月薪', ...forward.months.map((month) => `${month}个月`)].join(','));
      forward.rows.forEach((row, rowIndex) => {
        lines.push([
          String(forward.salaryRows[rowIndex] / 100),
          ...row.map((cell) => (cell.netCash / 100).toFixed(2)),
        ].join(','));
      });
    } else {
      lines.push(['目标年税后', ...reverse.months.map((month) => `${month}个月`)].join(','));
      reverse.rows.forEach((row, rowIndex) => {
        lines.push([
          String(reverse.targetRows[rowIndex] / 100),
          ...row.map((cell) => (cell.scenario ? (cell.scenario.salary / 100).toFixed(2) : '')),
        ].join(','));
      });
    }
    const blob = new Blob([`﻿${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `薪资情景矩阵-${view === 'forward' ? '正向' : '反向'}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function targetTone(netCash: number): string {
    const diff = netCash - target;
    if (Math.abs(diff) <= 5_000) return 'var(--positive-soft)';
    if (diff > 0) return 'color-mix(in srgb, var(--primary-soft) 55%, var(--surface))';
    return 'color-mix(in srgb, var(--danger-soft) 55%, var(--surface))';
  }

  const nearest = useMemo(() => {
    if (view !== 'forward') return null;
    const cells = forward.rows.flat();
    if (cells.length === 0) return null;
    const cell = cells.reduce((best, candidate) =>
      Math.abs(candidate.netCash - target) < Math.abs(best.netCash - target) ? candidate : best
    );
    return { salary: cell.salary, bonus: cell.bonus, distance: Math.abs(cell.netCash - target) };
  }, [forward, target, view]);

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">情景矩阵</h2>
            <p className="hint mt-1">正向查看不同工资/年终奖结构的税后现金；反向查看达到目标收入所需的税前月薪。</p>
          </div>
          <div className="flex rounded-lg border p-0.5" style={{ borderColor: 'var(--border)' }}>
            {(['forward', 'reverse'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${view === item ? 'btn-primary' : ''}`}
                style={view === item ? undefined : { color: 'var(--text-muted)' }}
                onClick={() => setView(item)}
              >
                {item === 'forward' ? '税前 → 税后' : '目标 → 税前'}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          {view === 'forward' ? (
            <div className="w-48">
              <label className="label">目标年度税后现金（正向高亮）</label>
              <CurrencyInput value={target} onChange={setTarget} ariaLabel="矩阵目标税后现金" />
            </div>
          ) : (
            <span className="hint">反向矩阵按内置目标档位（10 万–80 万）计算</span>
          )}
          <button type="button" className="btn text-xs" onClick={downloadCsv}>导出 CSV</button>
          {nearest ? (
            <span className="hint">
              最接近目标：{formatCentsRounded(nearest.salary)}/月 + 年终奖 {formatCentsRounded(nearest.bonus)}，差 {formatCentsRounded(nearest.distance)}
            </span>
          ) : null}
        </div>
      </div>

      {view === 'forward' ? (
        <div className="card overflow-hidden">
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="data-table matrix-table">
              <thead>
                <tr>
                  <th>税前月薪 \\ 年终奖月数</th>
                  {forward.months.map((month) => <th key={month}>{month}</th>)}
                </tr>
              </thead>
              <tbody>
                {forward.rows.map((row, rowIndex) => (
                  <tr key={forward.salaryRows[rowIndex]}>
                    <td className="font-semibold">{formatCentsRounded(forward.salaryRows[rowIndex])}</td>
                    {row.map((cell) => (
                      <td key={`${cell.salary}-${cell.bonusMonths}`} style={{ padding: '0.35rem 0.45rem' }}>
                        <button
                          type="button"
                          className={`matrix-cell w-full ${Math.abs(cell.delta) <= 5_000 ? 'matrix-hit' : ''}`}
                          style={{ background: targetTone(cell.netCash) }}
                          title={`税前总包 ${formatCentsRounded(cell.gross)} / 个税 ${formatCentsRounded(cell.tax)} / 年终奖 ${formatCentsRounded(cell.bonus)}`}
                          onClick={() => onApply(cell.salary, cell.bonus)}
                        >
                          {formatCentsRounded(cell.netCash)}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3 px-4 py-3 text-[0.68rem]" style={{ color: 'var(--text-muted)' }}>
            <span><span className="badge badge-positive">绿底</span> 接近目标（±5,000 元）</span>
            <span><span className="badge badge-primary">蓝底</span> 超过目标</span>
            <span><span className="badge badge-danger">红底</span> 未达目标</span>
            <span>点击单元格载入正向计算</span>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="data-table matrix-table">
              <thead>
                <tr>
                  <th>目标年税后 \\ 年终奖月数</th>
                  {reverse.months.map((month) => <th key={month}>{month}</th>)}
                </tr>
              </thead>
              <tbody>
                {reverse.rows.map((row, rowIndex) => (
                  <tr key={reverse.targetRows[rowIndex]}>
                    <td className="font-semibold">{formatCentsRounded(reverse.targetRows[rowIndex])}</td>
                    {row.map((cell) => (
                      <td key={`${cell.target}-${cell.bonusMonths}`} style={{ padding: '0.35rem 0.45rem' }}>
                        {cell.scenario ? (
                          <button
                            type="button"
                            className="matrix-cell w-full"
                            style={{ background: 'var(--surface-subtle)' }}
                            title={`年终奖 ${formatCentsRounded(cell.scenario.bonus)} / 个税 ${formatCentsRounded(cell.scenario.tax)}`}
                            onClick={() => onApply(cell.scenario!.salary, cell.scenario!.bonus)}
                          >
                            {formatCentsRounded(cell.scenario.salary)}
                          </button>
                        ) : (
                          <span className="matrix-cell inline-block text-center" style={{ color: 'var(--text-faint)' }}>—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 text-[0.68rem]" style={{ color: 'var(--text-muted)' }}>
            单元格为达到目标所需的税前月薪；每格取税前总包最低的解。点击可载入正向计算。
          </div>
        </div>
      )}
      <p className="hint">
        矩阵假定其他输入（城市、基数、公积金比例、专项扣除、计税方式）与左侧正向计算一致；年终奖月数 = 年终奖 ÷ 税前月薪。
        {input.salaryStructure === 'split' ? ' 当前为“基本工资 + 绩效工资”结构，矩阵中的税前月薪为合计，基本/绩效按当前比例拆分。' : ''}
      </p>
    </div>
  );
}
