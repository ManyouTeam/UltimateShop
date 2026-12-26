import { isMap, type Document } from 'yaml'
import { economies, economyHooks } from './catalog.ts'
import { t } from './i18n.ts'
import type { Entry } from './inventory.ts'
import { material } from './materials.ts'
import { child, isSection, put, str, type NodePath, type Section } from './yaml.ts'

export type Direction = 'buy' | 'sell'
export const directions: Direction[] = ['buy', 'sell']

export function money(amount: number | bigint | string, currency = 'Vault') {
  const vanilla = currency === 'exp' || currency === 'levels'
  const unit =
    currency === 'Vault'
      ? t('金币')
      : currency === 'PlayerPoints'
        ? t('点券')
        : currency === 'exp'
          ? t('经验点数')
          : currency === 'levels'
            ? t('经验等级')
            : currency
  return {
    [vanilla ? 'economy-type' : 'economy-plugin']: currency,
    amount,
    placeholder: '{amount} ' + unit,
    'start-apply': 0,
  }
}

// ObjectPrices resolves a shared rule first. The remaining order follows
// AbstractSingleThing.initType, including rules without a money or item source.
export function sourceOf(data: Section) {
  if (data['shared-price'] != null) return 'shared-price'
  if (data['hook-plugin'] != null && data['hook-item'] != null) return 'hook'
  if (data['match-item'] != null) return 'match-item'
  if (data['match-placeholder'] != null) return 'match-placeholder'
  if (data['economy-plugin'] != null) return str(data['economy-plugin'])
  if (data['economy-type'] != null) return str(data['economy-type'])
  if (data.material != null || data.item != null) return 'material'
  return data.amount != null ? 'reserve' : 'free'
}

export function priceRule(key: string, rule: Section) {
  const type = sourceOf(rule)
  const shared = str(rule['shared-price'])
  const plugin = str(rule['economy-plugin'])
  const currencyId = plugin ? str(rule['economy-type']) : ''
  const reference = shared || str(rule['hook-item'] ?? rule.material ?? rule.item)
  const currency =
    type === 'exp'
      ? t('经验点数')
      : type === 'levels'
        ? t('经验等级')
        : type === 'shared-price'
          ? shared || t('共享价格')
          : type === 'hook' || type === 'material'
            ? reference || t('物品')
            : type === 'match-item'
              ? t('物品匹配')
              : type === 'match-placeholder'
                ? t('占位符')
                : type === 'free'
                  ? t('免费')
                  : type === 'reserve'
                    ? t('仅执行动作')
                    : [type, currencyId].filter(Boolean).join(' · ') || t('自定义')
  return {
    key,
    rule,
    type,
    currency,
    reference,
    shared,
    plugin,
    currencyId,
    amount: str(rule.amount),
  }
}

export type PriceRule = ReturnType<typeof priceRule>

export function price(entry: Entry, dir: Direction, general: Section = {}) {
  const group = dir + '-prices'
  const config = entry.config
  const owner = isSection(config[group])
    ? config
    : isSection(general[group])
      ? general
      : isSection(config.prices)
        ? config
        : general
  const actual = isSection(owner[group]) ? group : isSection(owner.prices) ? 'prices' : group
  const options = child(owner, actual)
  const order = entry.fieldOrder[actual]
  const ids =
    order.length && order.every(id => Object.hasOwn(options, id)) ? order : Object.keys(options)
  const list = ids.map(id => priceRule(id, child(options, id)))
  const first = list[0] ?? priceRule('1', { 'economy-plugin': 'Vault' })
  const inherited = owner !== config && isSection(owner[actual])
  return {
    ...first,
    group,
    actual,
    options,
    list,
    enabled: !!ids.length,
    multiple: ids.length > 1,
    inherited,
  }
}

export type PriceGroup = ReturnType<typeof price>

// Editing one direction must not rewrite the other direction or the defaults
// of every other product. Clone the YAML node to keep comments and ID order.
export function localPrices(doc: Document, entry: Entry, p: PriceGroup) {
  const path = [...entry.path, p.group]
  if (p.inherited || p.actual !== p.group) {
    const source = p.inherited ? ['general-configs'] : entry.path
    const group = doc.getIn([...source, p.actual], true)
    if (!isMap(group)) {
      throw new Error(t('找不到可添加字段的配置节。'))
    }
    doc.setIn(path, group.clone())
  } else if (!doc.hasIn(path)) {
    put(doc, path, {})
  }
  return path
}

export function disablePrices(doc: Document, entry: Entry, dir: Direction, general: Section) {
  const group = dir + '-prices'
  // An empty section masks the plugin's fallback to general-configs or prices.
  const fallback =
    isSection(general[group]) || isSection(general.prices) || isSection(entry.config.prices)
  put(doc, [...entry.path, group], fallback ? {} : undefined)
}

const sourceKeys = [
  'economy-plugin',
  'economy-type',
  'material',
  'item',
  'hook-plugin',
  'hook-item',
  'hook-item-type',
  'match-item',
  'match-placeholder',
  'shared-price',
]

function sourceFields(type: string, reference: string): Section {
  switch (type) {
    case 'shared-price':
      return { 'shared-price': reference }
    case 'material':
      return { material: reference || 'EMERALD' }
    case 'hook':
      return { 'hook-plugin': 'ItemsAdder', 'hook-item': reference }
    case 'match-item':
      return { 'match-item': { material: ['EMERALD'] } }
    case 'match-placeholder':
      return { 'match-placeholder': '%vault_eco_balance%' }
    case 'exp':
    case 'levels':
      return { 'economy-type': type }
    case 'reserve':
    case 'free':
      return {}
    default:
      return { 'economy-plugin': type }
  }
}

function defaultText(data: Section) {
  const type = sourceOf(data)
  if (type === 'shared-price') return undefined
  if (type === 'material') {
    const id = str(data.material ?? data.item)
    return '{amount} × ' + (str(data.name) || material(id).name)
  }
  if (type === 'hook') return '{amount} × ' + (str(data['hook-item']) || t('物品'))
  if (type === 'match-item') return '{amount} × ' + t('物品')
  if (type === 'free') return t('免费')
  if (type === 'reserve' || type === 'match-placeholder') return '{amount}'
  if (data['economy-plugin'] && data['economy-type']) return '{amount} ' + str(data['economy-type'])
  return money(0, type).placeholder
}

// Never replace a custom placeholder (including color codes and {lang}).
export function syncPriceText(doc: Document, at: NodePath, before: Section, after: Section) {
  if (before.placeholder == null || before.placeholder === defaultText(before)) {
    put(doc, [...at, 'placeholder'], defaultText(after))
  }
}

export function changeSource(
  doc: Document,
  at: NodePath,
  before: Section,
  type: string,
  reference = '',
  isPrice = true,
) {
  const source = sourceFields(type, reference)
  const updated = { ...before }
  for (const key of sourceKeys) {
    if (before[key] != null || source[key] != null) {
      put(doc, [...at, key], source[key])
    }
    delete updated[key]
  }
  Object.assign(updated, source)
  if (type === 'free') {
    put(doc, [...at, 'amount'], undefined)
    delete updated.amount
  } else if (type !== 'shared-price' && before.amount == null) {
    put(doc, [...at, 'amount'], 1)
    updated.amount = 1
  }
  if (isPrice) {
    syncPriceText(doc, at, before, updated)
  }
}

export function checkPrice(row: PriceRule) {
  if (row.type === 'shared-price' && !row.shared.trim()) return t('请填写价格引用的 ID。')
  if (row.type === 'material' && !row.reference.trim()) return t('请先选择物品材质。')
  if (row.type === 'hook' && (!str(row.rule['hook-plugin']).trim() || !row.reference.trim())) {
    return t('请填写物品提供插件和第三方物品 ID。')
  }
  if (row.type === 'match-placeholder' && !str(row.rule['match-placeholder']).trim()) {
    return t('请填写余额占位符。')
  }
  if (economies.includes(row.type) && economyHooks[row.type] && !row.currencyId.trim()) {
    return t('请填写 {0} 的货币 ID。', row.type)
  }
  if (row.amount.trim() && Number(row.amount) < 0) return t('价格不能小于 0。')
  return ''
}
