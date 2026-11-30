import { Badge } from './common/Badge';
import { Card } from './common/Card';
import { CITY_DATA } from '../data/cities';

export function Assumptions() {
  return (
    <div className="space-y-4">
      <Card title="计算口径与假设" subtitle="结果用于测算，实际以单位工资单、税务申报和当地经办机构为准。">
        <div className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          <p><strong style={{ color: 'var(--text)' }}>税后现金</strong> = 12 个月工资到手 + 年终奖净额；不包含公积金、医保个人账户、养老个人账户。</p>
          <p><strong style={{ color: 'var(--text)' }}>收入录入</strong>支持按月或按税前年薪；年薪只指 12 个月工资，不含年终奖，月薪 = 年薪 ÷ 12。工资构成支持“合并月薪”或“基本工资 + 绩效工资”；拆分时社保/公积金默认按基本工资作为缴费基数，个税按基本+绩效合计计算。</p>
          <p><strong style={{ color: 'var(--text)' }}>公积金基数</strong>支持按总月薪、按基本工资、按全年总薪酬（12 个月工资 + 年终奖）折算或手动指定；全年总薪酬口径仅用于测算，实际通常按上年度月均工资核定。</p>
          <p><strong style={{ color: 'var(--text)' }}>单位时薪</strong>= 月工资 ÷（每天工作时长 × 每月计薪天数）。默认每天 8 小时、每月 21.75 天；可分别查看税前、基本工资和税后时薪。</p>
          <p><strong style={{ color: 'var(--text)' }}>月度预扣</strong>采用居民个人工资薪金累计预扣法，使用年度综合所得税率表；工资不变时，月度到手会随累计所得跨档而变化。</p>
          <p><strong style={{ color: 'var(--text)' }}>年终奖</strong>支持单独计税、并入综合所得和自动取低。单独计税政策执行至 2027-12-31，每人每年只能使用一次；本工具只计算一笔年终奖。</p>
          <p><strong style={{ color: 'var(--text)' }}>五险一金基数</strong>默认按税前月薪估算并 clamp 到城市上下限；实际通常按上年度月均工资申报，可在“城市参数覆盖”或基数模式中手动修正。年终奖不计入当期基数，但会影响下一年度基数，本工具不追溯。</p>
          <p><strong style={{ color: 'var(--text)' }}>医保个人账户</strong>按城市规则计入，通常只含个人缴纳部分；公司缴纳部分进统筹。养老个人账户为个人养老缴费，不含利息。公积金账户含个人和公司缴纳部分。</p>
          <p><strong style={{ color: 'var(--text)' }}>专项附加扣除</strong>假设每月预扣时已申报；若次年汇算才补扣，月度到手会偏低、年度汇算可能退税。大病医疗通常只在年度汇算扣除，本工具不计入月度预扣。</p>
          <p><strong style={{ color: 'var(--text)' }}>个人养老金</strong>按税前现金缴款建模：减少应纳税所得额，若勾选“从到手现金扣除”也减少到手；不建模领取时 3% 税负。企业年金、股票期权、劳务报酬等未建模。</p>
          <p>本工具假设单一雇主、全年 12 个月在职、固定月薪、一笔年终奖；不支持 13 薪、多笔奖金、补发工资、年中入职/离职、多雇主汇算。</p>
          <p>金额内部以“分”计算、到分展示；部分城市或单位按元取整，结果可能相差几元。</p>
        </div>
      </Card>

      <Card title="税率表" subtitle="综合所得年度税率表与年终奖单独计税月度换算表。">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>全年应纳税所得额</th><th>税率</th><th>速算扣除数</th></tr>
              </thead>
              <tbody>
                {[
                  ['≤ 36,000', '3%', '0'],
                  ['36,000–144,000', '10%', '2,520'],
                  ['144,000–300,000', '20%', '16,920'],
                  ['300,000–420,000', '25%', '31,920'],
                  ['420,000–660,000', '30%', '52,920'],
                  ['660,000–960,000', '35%', '85,920'],
                  ['> 960,000', '45%', '181,920'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td>{row[0]}</td><td>{row[1]}</td><td>{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>年终奖 ÷ 12</th><th>税率</th><th>速算扣除数</th></tr>
              </thead>
              <tbody>
                {[
                  ['≤ 3,000', '3%', '0'],
                  ['3,000–12,000', '10%', '210'],
                  ['12,000–25,000', '20%', '1,410'],
                  ['25,000–35,000', '25%', '2,660'],
                  ['35,000–55,000', '30%', '4,410'],
                  ['55,000–80,000', '35%', '7,160'],
                  ['> 80,000', '45%', '15,160'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td>{row[0]}</td><td>{row[1]}</td><td>{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="hint mt-3">年终奖单独计税存在跳档盲区：临界点 36,000 / 144,000 / 300,000 / 420,000 / 660,000 / 960,000。年终奖略高于临界点时，到手可能反而下降。</p>
      </Card>

      <Card title="城市数据" subtitle={`当前数据版本 ${CITY_DATA.dataVersion}，最后核验 ${CITY_DATA.lastVerifiedAt}。`}>
        <div className="space-y-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <p>城市数据由内置 JSON 提供，可在“城市参数覆盖”中修正。标记为“待核验/部分核验”的城市请务必以当地人社、医保、公积金中心最新通知为准。</p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>城市</th><th>社保基数</th><th>公积金基数</th><th>核验状态</th></tr>
              </thead>
              <tbody>
                {CITY_DATA.cities.map((city) => (
                  <tr key={city.id}>
                    <td>{city.name}</td>
                    <td>{city.socialBase.floor / 100}–{city.socialBase.ceil / 100}</td>
                    <td>{city.housingFundBase.floor / 100}–{city.housingFundBase.ceil / 100}</td>
                    <td>
                      <Badge tone={city.verification === 'official' ? 'positive' : city.verification === 'partial' ? 'accent' : 'danger'}>
                        {city.verification === 'official' ? '官方核验' : city.verification === 'partial' ? '部分核验' : '待核验'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <Card title="隐私与免责声明">
        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          本工具为纯前端页面，薪资输入和城市覆盖只保存在本机浏览器 localStorage，不上传服务器。清除浏览器数据会丢失参数。
          计算结果仅供参考，不构成税务、法律或财务建议；请以单位工资单、个税申报系统和当地社保/公积金经办机构为准。
        </p>
      </Card>
    </div>
  );
}
