import { t } from './i18n.ts'
import { money } from './prices.ts'
import { productKinds, type FormSection } from './schema.ts'
import { firstSection, valueAt } from './structure.ts'
import { isSection, section, type NodePath, type Section } from './yaml.ts'

export interface FormatTarget {
  name: string
  path: NodePath
  value: Section
  exists: boolean
}

export function targetsFor(ctx: FormSection) {
  const data = section(ctx.data)
  const result: FormatTarget[] = []

  function option(name: string, key: string, value: Section = {}) {
    const path = [key]
    const current = valueAt(data, path)
    const exists = isSection(current)
    if (exists || current == null || (Array.isArray(current) && !current.length)) {
      result.push({ name, path: [...ctx.path, ...path], value, exists })
    }
  }

  const kind = ctx.kind
  if (productKinds.includes(kind) || kind === 'button' || ['stick', 'chest'].includes(kind)) {
    const base = firstSection(data.products)
    option(t('展示物品'), 'display-item', { material: base?.material ?? 'PAPER' })
  }
  if (productKinds.includes(kind)) {
    option(t('商品内容'), 'products', { 1: { material: 'STONE', amount: 1 } })
    option(t('购买价格'), 'buy-prices', { 1: money(1) })
    option(t('出售价格'), 'sell-prices', { 1: money(1) })
    option(t('购买动作'), 'buy-actions')
    option(t('出售动作'), 'sell-actions')
    option(t('购买条件'), 'buy-conditions')
    option(t('出售条件'), 'sell-conditions')
    option(t('失败动作'), 'fail-actions')
  }
  if (['stick', 'chest', 'button'].includes(kind)) {
    option(t('执行动作'), 'actions')
    option(t('使用条件'), 'conditions')
    if (kind === 'button') {
      option(t('可见条件'), 'display-conditions')
      option(t('失败动作'), 'fail-actions')
    }
  }
  if (kind === 'condition') {
    option(t('满足时执行'), 'meet-actions')
    option(t('不满足时执行'), 'not-meet-actions')
    if (['not', 'any'].includes(String(data.type))) {
      option(t('嵌套条件'), 'conditions')
    }
  }
  if (kind === 'action') {
    if (['any', 'delay', 'chance', 'conditional', 'prompt'].includes(String(data.type))) {
      option(t('嵌套动作'), 'actions')
    }
    if (data.type === 'prompt') {
      option(t('取消时执行'), 'cancel-actions')
    }
    if (data.type === 'conditional') {
      option(t('判断条件'), 'conditions')
    }
  }
  return result
}
