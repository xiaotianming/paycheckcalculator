import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Calculator, Info, Moon, Printer, RotateCcw, Sun } from 'lucide-react';
import { Assumptions } from './components/Assumptions';
import { Badge } from './components/common/Badge';
import { Card } from './components/common/Card';
import { Tabs } from './components/common/Tabs';
import { CitySelector } from './components/inputs/CitySelector';
import { ContributionSettings } from './components/inputs/ContributionSettings';
import { DeductionInputs } from './components/inputs/DeductionInputs';
import { SalaryInputs } from './components/inputs/SalaryInputs';
import { TaxSettings } from './components/inputs/TaxSettings';
import { ScenarioMatrix } from './components/matrix/ScenarioMatrix';
import { AccountCards } from './components/results/AccountCards';
import { IncomeComposition, MonthlyChart } from './components/results/Charts';
import { ContributionTable } from './components/results/ContributionTable';
import { HourlyCards } from './components/results/HourlyCards';
import { MonthlySchedule } from './components/results/MonthlySchedule';
import { SummaryCards } from './components/results/SummaryCards';
import { TaxComparison } from './components/results/TaxComparison';
import { WarningsPanel } from './components/results/WarningsPanel';
import { ReversePlanner } from './components/reverse/ReversePlanner';
import { getSpecialDeductionMonthly, withMonthlySalary } from './domain/contributions';
import { formatCents, formatCentsRounded } from './domain/money';
import { validateInput } from './domain/validation';
import { useCalculator } from './hooks/useCalculator';

const TABS = [
  { id: 'forward', label: '正向计算' },
  { id: 'reverse', label: '反算规划' },
  { id: 'matrix', label: '情景矩阵' },
  { id: 'guide', label: '计算说明' },
];

function App() {
  const calc = useCalculator();
  const [tab, setTab] = useState('forward');
  // 正向计算分两步：先填写（第一页），点按钮后再展示计算结果。
  const [forwardView, setForwardView] = useState<'input' | 'result'>('input');
  const specialDeductionMonthly = useMemo(
    () => getSpecialDeductionMonthly(calc.input.deductionDetail, calc.input.deductionMode, calc.input.deductionTotal),
    [calc.input.deductionDetail, calc.input.deductionMode, calc.input.deductionTotal],
  );
  const inputErrors = useMemo(() => validateInput(calc.input), [calc.input]);
  const warnings = useMemo(
    () => [
      ...inputErrors.map((message, index) => ({ code: `input-${index}`, severity: 'error' as const, message })),
      ...calc.result.annual.warnings,
    ],
    [inputErrors, calc.result.annual.warnings],
  );

  function applyScenario(salary: number, bonus: number) {
    calc.setInput((current) => withMonthlySalary({ ...current, bonus: Math.round(bonus) }, salary));
    setTab('forward');
    setForwardView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetEverything() {
    if (window.confirm('确定清空本机保存的输入和城市自定义参数吗？')) {
      calc.resetAll();
      setTab('forward');
      setForwardView('input');
    }
  }

  function showResults() {
    setForwardView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function editInputs() {
    setForwardView('input');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <header className="no-print flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
              style={{ background: 'var(--primary)', color: 'var(--surface)' }}
            >
              <Calculator size={22} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">薪资到手计算器</h1>
                <Badge tone="primary">数据 {calc.dataVersion}</Badge>
                <Badge tone={calc.city.verification === 'official' ? 'positive' : calc.city.verification === 'partial' ? 'accent' : 'danger'}>
                  {calc.city.name} · {calc.city.verification === 'official' ? '官方核验' : calc.city.verification === 'partial' ? '部分核验' : '待核验'}
                </Badge>
              </div>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                月薪/年薪 · 基本+绩效 · 年终奖 · 五险一金 · 个税 · 反算规划
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn no-print" onClick={() => window.print()} title="打印当前页面">
              <Printer size={15} /> 打印
            </button>
            <button type="button" className="btn no-print" onClick={calc.toggleTheme} title="切换深浅色">
              {calc.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              {calc.theme === 'dark' ? '浅色' : '深色'}
            </button>
            <button type="button" className="btn no-print" onClick={resetEverything} title="清空本地数据">
              <RotateCcw size={15} /> 重置
            </button>
          </div>
        </header>

        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs tabs={TABS} active={tab} onChange={setTab} />
          <div className="hidden items-center gap-2 text-[0.7rem] sm:flex" style={{ color: 'var(--text-faint)' }}>
            <Info size={13} />
            纯前端计算，输入只保存在本机
          </div>
        </div>

        <main className="mt-4 fade-in">
          {tab === 'forward' ? (
            forwardView === 'input' ? (
              <div className="mx-auto max-w-[1100px]">
                <div className="grid items-start gap-4 lg:grid-cols-2">
                  <div className="min-w-0 space-y-4">
                    <Card title="城市与数据" subtitle="选择城市后自动带出社保/公积金基数上下限">
                      <CitySelector cities={calc.cities} city={calc.city} onChange={calc.changeCity} />
                    </Card>
                    <Card title="收入" subtitle="税前月薪与年终奖；年终奖会影响计税方式">
                      <SalaryInputs input={calc.input} onChange={calc.updateInput} />
                    </Card>
                  </div>
                  <div className="min-w-0 space-y-4">
                    <Card title="五险一金与公积金" subtitle="比例默认取城市数据，可展开覆盖">
                      <ContributionSettings
                        input={calc.input}
                        city={calc.city}
                        override={calc.cityOverrides}
                        onChange={calc.updateInput}
                        onOverrideChange={calc.setCityOverride}
                        onOverrideReset={calc.resetCityOverride}
                      />
                    </Card>
                    <Card title="专项附加扣除" subtitle="明细自动汇总，也可直接填月度总额">
                      <DeductionInputs input={calc.input} onChange={calc.updateInput} />
                    </Card>
                  </div>
                </div>
                <div className="mt-4">
                  <Card title="计税方式" subtitle="年终奖单独计税或并入综合所得">
                    <TaxSettings input={calc.input} onChange={calc.updateInput} />
                  </Card>
                </div>

                <div className="sticky bottom-4 z-10 mt-4">
                  <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0 text-xs" style={{ color: 'var(--text-muted)' }}>
                      填写完成后，查看月度到手、个税、五险一金与账户入账明细
                    </div>
                    <button type="button" className="btn btn-primary px-6 py-2.5 text-sm" onClick={showResults}>
                      查看计算结果 <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-[1000px] space-y-4 fade-in">
                <div className="no-print flex flex-wrap items-center justify-between gap-3">
                  <button type="button" className="btn" onClick={editInputs}>
                    <ArrowLeft size={15} /> 返回修改
                  </button>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span className="badge badge-muted">{calc.city.name}</span>
                    <span>
                      税前月薪{' '}
                      <strong className="num" style={{ color: 'var(--text)' }}>{formatCentsRounded(calc.input.salary)}</strong>
                    </span>
                    {calc.input.bonus > 0 ? (
                      <span>
                        年终奖{' '}
                        <strong className="num" style={{ color: 'var(--text)' }}>{formatCentsRounded(calc.input.bonus)}</strong>
                      </span>
                    ) : null}
                    {specialDeductionMonthly > 0 ? (
                      <span>
                        专项扣除{' '}
                        <strong className="num" style={{ color: 'var(--text)' }}>{formatCentsRounded(specialDeductionMonthly)}</strong>/月
                      </span>
                    ) : null}
                  </div>
                </div>

                <SummaryCards annual={calc.result.annual} />
                {warnings.length > 0 ? <WarningsPanel warnings={warnings} /> : null}
                <Card title="单位时长工资" subtitle="按每天工作时长和每月计薪天数折算">
                  <HourlyCards annual={calc.result.annual} />
                </Card>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Card title="账户入账" subtitle="公积金、医保、养老个人账户">
                    <AccountCards annual={calc.result.annual} />
                  </Card>
                  <Card title="月度到手走势" subtitle="奖金月以琥珀色标出">
                    <MonthlyChart rows={calc.result.monthly} bonusMonth={calc.input.bonusMonth} />
                  </Card>
                </div>
                <Card title="收入构成" subtitle="企业总成本视角：税前 + 公司五险一金">
                  <IncomeComposition annual={calc.result.annual} />
                </Card>
                <Card title="五险一金明细" subtitle="按月列示，含个人与单位缴纳">
                  <ContributionTable lines={calc.result.contributions} />
                </Card>
                <Card title="年终奖计税对比" subtitle="单独计税 vs 并入综合所得">
                  <TaxComparison annual={calc.result.annual} />
                </Card>
                <Card title="年度汇算参考" subtitle="稳定收入假设下的已预扣与年度应缴差异">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="card-soft p-3">
                      <div className="hint">已预扣合计</div>
                      <div className="num mt-1 font-bold">{formatCents(calc.result.annual.reconciliation.withheld)}</div>
                    </div>
                    <div className="card-soft p-3">
                      <div className="hint">年度应缴</div>
                      <div className="num mt-1 font-bold">{formatCents(calc.result.annual.reconciliation.liability)}</div>
                    </div>
                    <div className="card-soft p-3">
                      <div className="hint">预计退税 / 补税</div>
                      <div
                        className="num mt-1 font-bold"
                        style={{ color: calc.result.annual.reconciliation.delta >= 0 ? 'var(--positive)' : 'var(--danger)' }}
                      >
                        {formatCentsRounded(Math.abs(calc.result.annual.reconciliation.delta))}
                        <span className="ml-1 text-[0.65rem] font-normal">
                          {calc.result.annual.reconciliation.delta > 0 ? '退税' : calc.result.annual.reconciliation.delta < 0 ? '补税' : '一致'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="hint mt-2">单一雇主、全年在职、扣除不变时通常接近 0；换工作、年中入职或补录扣除会产生差异。</p>
                </Card>
                <Card title="月度到手明细" subtitle="累计预扣法下逐月税额与到手">
                  <MonthlySchedule rows={calc.result.monthly} bonusMonth={calc.input.bonusMonth} />
                </Card>
              </div>
            )
          ) : null}

          {tab === 'reverse' ? (
            <ReversePlanner
              input={calc.input}
              city={calc.city}
              payroll={calc.result}
              onApply={applyScenario}
            />
          ) : null}

          {tab === 'matrix' ? (
            <ScenarioMatrix input={calc.input} city={calc.city} onApply={applyScenario} />
          ) : null}

          {tab === 'guide' ? <Assumptions /> : null}
        </main>

        <footer className="no-print mt-10 border-t pt-4 text-[0.7rem] leading-relaxed" style={{ borderColor: 'var(--border)', color: 'var(--text-faint)' }}>
          <p>结果按用户输入与内置规则测算，仅供参考，不构成税务、法律或财务建议。城市数据请以当地人社/医保/公积金中心最新通知为准。</p>
          <p className="mt-1">纯前端运行；薪资与自定义参数仅保存在本机 localStorage，不上传服务器。</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
