import { t } from './i18n.ts'
import { isSection, section, str } from './yaml.ts'

// ObjectItem falls back to ANY after applying the shop's general-configs.
// ObjectPrices and ObjectProducts differ for ANY: payouts are ordered, rewards
// are random. Keep these meanings separate in every place the mode is edited.
export const modes = ['CLASSIC_ALL', 'CLASSIC_ANY', 'ALL', 'ANY'] as const
type Mode = (typeof modes)[number]

const price: Record<Mode, [string, string]> = {
  CLASSIC_ALL: [
    '固定单价 · 全部',
    '购买时，玩家需支付所有符合条件的费用；出售时，玩家获得所有符合条件的奖励。批量交易按固定单价结算。',
  ],
  CLASSIC_ANY: [
    '固定单价 · 按序选一',
    '购买时，按顺序扣除玩家可支付的第一项费用；出售时，发放符合条件的第一项奖励。批量交易按固定单价结算。',
  ],
  ALL: [
    '逐份计价 · 全部',
    '购买时，玩家需支付所有符合条件的费用；出售时，玩家获得所有符合条件的奖励。每份单独计价，适用于阶梯价格。',
  ],
  ANY: [
    '逐份计价 · 按序选一',
    '每份单独计价。购买时，按顺序扣除玩家可支付的第一项费用；出售时，发放符合条件的第一项奖励。',
  ],
}
const product: Record<Mode, [string, string]> = {
  CLASSIC_ALL: [
    '固定组合 · 全部',
    '购买时，玩家获得整套商品；出售时，玩家需提交整套商品。同一次交易的每份商品内容相同。',
  ],
  CLASSIC_ANY: [
    '固定组合 · 一种',
    '购买时，随机发放一种符合条件的商品；出售时，按顺序收取玩家持有数量充足的第一种商品。同一次交易仅选择一次。',
  ],
  ALL: [
    '逐份判断 · 全部',
    '每份单独判断。购买时，玩家获得所有符合条件的商品；出售时，玩家需提交所有符合条件的商品。',
  ],
  ANY: [
    '逐份判断 · 一种',
    '每份单独判断。购买时，随机发放一种符合条件的商品；出售时，按顺序收取玩家持有数量充足的第一种商品。',
  ],
}

export function modeInfo(mode: string, isProduct = false) {
  const list = isProduct ? product : price
  const [title, note] = Object.hasOwn(list, mode)
    ? list[mode as Mode]
    : ['自定义', '请核对服务器是否支持此模式。']
  return { title: t(title), note: t(note) }
}

export function suggestedMode(group: unknown, mode: string) {
  if (!mode.startsWith('CLASSIC_')) return ''
  const dynamic = Object.values(section(group)).some(
    row =>
      isSection(row) &&
      ((Array.isArray(row.apply) && row.apply.length > 0) ||
        Number(row['start-apply']) > 0 ||
        row['end-apply'] != null ||
        (row.amount != null && !Number.isFinite(Number(str(row.amount))))),
  )
  return dynamic ? mode.slice(8) : ''
}
