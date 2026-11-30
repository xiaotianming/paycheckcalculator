import { describe, expect, it } from 'vitest';
import { getCityById } from '../data/cities';
import { createDefaultInput } from '../data/defaults';
import { calculatePayroll } from '../domain/payroll';
import { buildForwardMatrix, buildReverseMatrix, DEFAULT_BONUS_MONTHS, DEFAULT_SALARY_ROWS, DEFAULT_TARGET_ROWS } from '../domain/matrix';

function fixture() {
  const city = getCityById('changsha');
  const input = createDefaultInput(city);
  return { city, input: { ...input, salary: 20_000 * 100, bonus: 30_000 * 100 } };
}

describe('scenario matrix', () => {
  it('builds a forward matrix that matches direct payroll results', () => {
    const { city, input } = fixture();
    const matrix = buildForwardMatrix(input, city, 300_000 * 100, DEFAULT_SALARY_ROWS, DEFAULT_BONUS_MONTHS);
    expect(matrix.rows).toHaveLength(DEFAULT_SALARY_ROWS.length);
    expect(matrix.rows[0]).toHaveLength(DEFAULT_BONUS_MONTHS.length);
    const cell = matrix.rows[0][0];
    const direct = calculatePayroll({ ...input, salary: cell.salary, bonus: cell.bonus }, city);
    expect(cell.netCash).toBe(direct.annual.netCash);
  });

  it('builds a reverse matrix with required salary or a dash', () => {
    const { city, input } = fixture();
    const matrix = buildReverseMatrix(input, city, DEFAULT_TARGET_ROWS, DEFAULT_BONUS_MONTHS);
    expect(matrix.rows).toHaveLength(DEFAULT_TARGET_ROWS.length);
    expect(matrix.rows[0]).toHaveLength(DEFAULT_BONUS_MONTHS.length);
    expect(matrix.rows[0][0].scenario).not.toBeNull();
    expect(matrix.rows[0][0].scenario?.salary).toBeGreaterThan(0);
  });
});
