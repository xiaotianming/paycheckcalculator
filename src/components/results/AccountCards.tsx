import { formatCentsRounded } from '../../domain/money';
import type { AnnualSummary } from '../../domain/types';

export function AccountCards({ annual }: { annual: AnnualSummary }) {
  const comprehensive = annual.netCash
    + annual.accounts.housingFund
    + annual.accounts.medical
    + annual.accounts.pension
    + annual.accounts.personalPension;

  const cards = [
    { label: '公积金账户（年）', value: annual.accounts.housingFund, sub: `个人 ${formatCentsRounded(annual.housingFundPersonal)} + 公司 ${formatCentsRounded(annual.housingFundCompany)}` },
    { label: '医保个人账户（年）', value: annual.accounts.medical, sub: '按城市规则计入，通常为个人缴纳部分' },
    { label: '养老个人账户（年）', value: annual.accounts.pension, sub: '个人缴费部分；不含统筹与利息' },
    { label: '含账户综合收益', value: comprehensive, sub: '到手现金 + 公积金 + 医保/养老个账 + 个人养老金；账户资金有使用限制' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map((card) => (
        <div key={card.label} className="card-soft p-3">
          <div className="hint">{card.label}</div>
          <div className="num mt-1 text-lg font-bold">{formatCentsRounded(card.value)}</div>
          <div className="hint mt-1">{card.sub}</div>
        </div>
      ))}
    </div>
  );
}
