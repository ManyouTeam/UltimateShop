import { t } from './i18n.ts'
import { conditionKey } from './schema.ts'
import type { Section } from './yaml.ts'

export const productGroups = ['display', 'contents', 'prices', 'limits', 'rules'] as const
export type EntryGroup = (typeof productGroups)[number]
export const buttonGroups: readonly EntryGroup[] = ['display', 'rules']

export function groupInfo(group: EntryGroup) {
  switch (group) {
    case 'display':
      return { title: t('展示物品'), icon: 'display-item' }
    case 'contents':
      return { title: t('交易内容'), icon: 'products' }
    case 'prices':
      return { title: t('交易价格'), icon: 'price-mode' }
    case 'limits':
      return { title: t('交易限制'), icon: 'clock' }
    case 'rules':
      return { title: t('条件与动作'), icon: 'branch' }
  }
}

// The plugin lets servers rename each of the four per-entry condition keys.
// Keep them next to the list whose IDs they reference, even after a rename.
export function groupFor(key: string, config: Section, product: boolean): EntryGroup {
  if (
    key === conditionKey(config, 'display-item') ||
    [
      'display-item',
      'display-name',
      'menu-visibility',
      'dialog',
      'ui',
      'add-lore',
      'bedrock',
      'allow-favourite',
    ].includes(key)
  ) {
    return 'display'
  }
  if (product) {
    if (key === conditionKey(config, 'products')) return 'contents'
    if (
      key === conditionKey(config, 'buy-prices') ||
      key === conditionKey(config, 'sell-prices') ||
      /(^|-)prices?(-|$)/.test(key)
    ) {
      return 'prices'
    }
    if (/(^|-)(limits?|times)(-|$)/.test(key)) return 'limits'
  }
  if (/(^|-)(actions?|conditions?|click-event)(-|$)/.test(key) || key === 'hide-message') {
    return 'rules'
  }
  return product ? 'contents' : 'display'
}
