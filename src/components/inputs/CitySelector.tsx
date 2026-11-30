import { Badge } from '../common/Badge';
import { formatCentsRounded } from '../../domain/money';
import type { CityRules } from '../../domain/types';

interface Props {
  cities: CityRules[];
  city: CityRules;
  onChange: (cityId: string) => void;
}

const verificationLabel = {
  official: { text: '官方核验', tone: 'positive' as const },
  partial: { text: '部分核验', tone: 'accent' as const },
  unverified: { text: '待核验', tone: 'danger' as const },
};

export function CitySelector({ cities, city, onChange }: Props) {
  const verification = verificationLabel[city.verification];
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <select
          className="input select text-sm font-semibold"
          aria-label="选择城市"
          value={city.id}
          onChange={(event) => onChange(event.target.value)}
        >
          {cities.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}{item.province && item.province !== item.name ? ` · ${item.province}` : ''}
            </option>
          ))}
        </select>
        <Badge tone={verification.tone}>{verification.text}</Badge>
      </div>
      <div className="grid grid-cols-2 gap-2 text-[0.7rem]" style={{ color: 'var(--text-muted)' }}>
        <div className="card-soft px-3 py-2">
          <div style={{ color: 'var(--text-faint)' }}>社保基数</div>
          <div className="num mt-0.5 font-semibold" style={{ color: 'var(--text)' }}>
            {formatCentsRounded(city.socialBase.floor)} – {formatCentsRounded(city.socialBase.ceil)}
          </div>
        </div>
        <div className="card-soft px-3 py-2">
          <div style={{ color: 'var(--text-faint)' }}>公积金基数</div>
          <div className="num mt-0.5 font-semibold" style={{ color: 'var(--text)' }}>
            {formatCentsRounded(city.housingFundBase.floor)} – {formatCentsRounded(city.housingFundBase.ceil)}
          </div>
        </div>
      </div>
      <p className="hint">
        生效期 {city.effectiveFrom}{city.effectiveTo ? ` 至 ${city.effectiveTo}` : ' 起'}
        {city.insurancePeriodNote ? `；${city.insurancePeriodNote}` : ''}
      </p>
      {city.sources[0] ? (
        <a
          className="hint underline decoration-dotted underline-offset-2"
          href={city.sources[0].url}
          target="_blank"
          rel="noreferrer"
          style={{ color: 'var(--primary)' }}
        >
          数据来源：{city.sources[0].title}
        </a>
      ) : null}
    </div>
  );
}
