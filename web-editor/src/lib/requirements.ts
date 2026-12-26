import { catalog } from './catalog.ts'
import { itemKinds, menuKinds, productKinds, type FormSection } from './schema.ts'
import { sourceOf } from './prices.ts'
import { section, str, type Section } from './yaml.ts'

export type Requirements = { premium?: boolean; paper?: string; plugin?: string }

const premium = { premium: true }
const dialog = { premium: true, paper: '1.21.9' }
const arcMenu = { premium: true, plugin: 'ArcMenu' }
const bedrock = { premium: true, plugin: 'Geyser / Floodgate' }
export const componentRequirements = { premium: true, paper: '1.21.5' }
const nbt = { premium: true, plugin: 'NBTAPI' }
const matcher = { plugin: 'MythicChanger' }
const componentVersions = Object.entries(catalog.components).sort(([a], [b]) =>
  a.localeCompare(b, 'en', { numeric: true }),
)
const paidScopes = new Set([
  'search',
  'favourite',
  'shared',
  'random',
  'conditional',
  'stick',
  'chest',
])
const paidActions = new Set([
  'chance',
  'delay',
  'any',
  'conditional',
  'prompt',
  'toggle_favourite',
  'add_favourite',
  'remove_favourite',
])
const config: Record<string, Requirements> = {
  editor: premium,
  'config-files.per-player-language': premium,
  'sell.sell-stick': premium,
  'sell.sell-chest': premium,
  'sell.shulker-box-sell': premium,
  'sell.multiplier': premium,
  'menu.dialog': dialog,
  'menu.prompt': premium,
  'menu.bedrock': bedrock,
  'menu.arcmenu': arcMenu,
  'menu.title-update': { premium: true, plugin: 'PacketEvents' },
  'menu.search-gui': premium,
  'menu.favourite-gui': premium,
  'menu.buy-more-menu': { premium: true, paper: '1.21.9' },
  'menu.click-event-actions': premium,
  'log-transaction': premium,
  'display-item.auto-translate-item-name': { paper: '1.17.1' },
  'display-item.auto-use-sprite-item-name': dialog,
  'placeholder.compare': premium,
  'placeholder.next': premium,
  'placeholder.sell-stick': premium,
  'bungeecord-sync': premium,
}

const item: Record<string, Requirements> = {
  component: componentRequirements,
  nbt,
  'plugin-enchants': { premium: true, plugin: 'AdvancedEnchantments' },
  'change-item': matcher,
  'match-item': matcher,
  equippable: premium,
  sprite: dialog,
  bedrock,
}

const renderers: Record<string, Requirements> = {
  dialog,
  ore: dialog,
  'item-action-list': dialog,
  arcmenu: arcMenu,
  form: bedrock,
}

export function scopeRequirements(id: string) {
  if (paidScopes.has(id)) {
    return premium
  }
}

export function ruleRequirements(type: string, condition = false) {
  if (condition ? type === 'any' || type === 'not' : paidActions.has(type)) {
    return premium
  }
}

export function resetRequirements(mode: string, time = '') {
  if (
    ['cron', 'RANDOM_PLACEHOLDER', 'CUSTOM', 'COOLDOWN_CUSTOM'].includes(mode) ||
    (mode.endsWith('TIMED') && time.includes(';;')) ||
    (mode.endsWith('TIMER') && time.split(':').length > 3)
  ) {
    return premium
  }
}

export function optionRequirements(
  ctx: FormSection,
  key: string,
  value: string,
): Requirements | undefined {
  if (key === 'type' && (ctx.kind === 'action' || ctx.kind === 'condition')) {
    return ruleRequirements(value, ctx.kind === 'condition')
  }
  if (key === 'type' && ctx.kind === 'modifier') {
    return modifierRequirements(value)
  }
  if (key === 'debuild-item-method' && value === 'COMPONENT') {
    return { premium: true, paper: '1.21.6' }
  }
  if (key === 'hook-item-method' && value === 'ITEMBRIDGE') {
    return { plugin: 'ItemBridge' }
  }
  if (key === 'menu-type' && ['search', 'favourite', 'favorite'].includes(value)) {
    return premium
  }
  if (
    (key === 'type' && ctx.path.at(-1) === 'force-ui') ||
    (['java', 'bedrock'].includes(key) && ctx.path.at(-1) === 'ui')
  ) {
    return Object.hasOwn(renderers, value) ? renderers[value] : undefined
  }
}

function modifierRequirements(type: string) {
  if (type === 'nbt') {
    return { plugin: 'NBTAPI' }
  }
  if (type === 'match_item') {
    return matcher
  }
}

export function tradeRequirements(row: Section): Requirements | undefined {
  const source = sourceOf(row)
  if (source === 'match-placeholder') {
    return premium
  }
  if (source === 'match-item') {
    return matcher
  }
  if (source === 'hook') {
    return { plugin: str(row['hook-plugin']) }
  }
  if (row['economy-plugin'] && source !== 'shared-price') {
    return { plugin: source }
  }
}

export function fieldRequirements(
  ctx: FormSection,
  key: string,
  value?: unknown,
): Requirements | undefined {
  const { kind, path, scope } = ctx
  const data = section(ctx.data)
  if (scope.id === 'language') {
    return
  }
  if (['actions', 'customClick', 'conditions'].includes(kind) && section(value).type) {
    return ruleRequirements(str(section(value).type), kind === 'conditions')
  }
  if (['things', 'prices'].includes(kind)) {
    return tradeRequirements(section(value))
  }
  if (kind === 'modifiers') {
    return modifierRequirements(str(section(value).type))
  }
  if (kind === 'modifier' && key === 'enabled') {
    return modifierRequirements(str(data.type))
  }
  if (key.endsWith('reset-mode')) {
    return resetRequirements(str(value), str(data[key.replace(/mode$/, 'time')]))
  }
  if (key === 'match-placeholder' && ['price', 'thing'].includes(kind)) {
    return premium
  }
  if (key === 'match-item' && ['price', 'thing', 'modifier', 'modifierRule'].includes(kind)) {
    return matcher
  }
  if (key === 'plugin-enchants') {
    return item[key]
  }
  if (scope.id === 'config') {
    const full = [...path, key].join('.')
    if (full === 'sell.sell-chest.hologram.plugin' && str(value)) {
      return { plugin: str(value) }
    }
    const name = key === 'enabled' ? path.join('.') : full
    if (Object.hasOwn(config, name)) {
      return config[name]
    }
  }
  if (key === 'hook-plugin' || key === 'economy-plugin') {
    const plugin = str(value)
    if (plugin) {
      return { plugin }
    }
  }
  if (itemKinds.includes(kind) && Object.hasOwn(item, key)) {
    return item[key]
  }
  if (kind === 'component') {
    if (key === 'damage-resistant' && Array.isArray(value)) {
      return { paper: '26.1' }
    }
    if (key === 'custom-data') {
      return { paper: '1.21.5', plugin: 'NBTAPI' }
    }
    for (const [version, fields] of componentVersions) {
      if (Object.hasOwn(fields, key)) {
        return { paper: version }
      }
    }
  }
  if (path.includes('component')) {
    if (['can-be-sheared', 'shear-sound', 'display-mode', 'display-text'].includes(key)) {
      return { paper: '1.21.6' }
    }
    if (key === 'bypassed-by' && path.at(-1) === 'blocks-attacks' && Array.isArray(value)) {
      return { paper: '26.1' }
    }
  }
  if (
    ['meet-actions', 'not-meet-actions'].includes(key) ||
    (key === 'buy-more-menu' && kind === 'action')
  ) {
    return premium
  }
  if (
    menuKinds.includes(kind) ||
    productKinds.includes(kind) ||
    ['shop', 'settings', 'button', 'visibility', 'renderer', 'ui', 'renderers'].includes(kind)
  ) {
    if (Object.hasOwn(renderers, key)) {
      return renderers[key]
    }
    if (key === 'show-sprite') {
      return dialog
    }
    if (key === 'bedrock') {
      return bedrock
    }
    if (
      [
        'allow-favourite',
        'custom-command',
        'dynamic-layout',
        'shared-use-times',
        'use-times-group',
        'buy-more-menu',
      ].includes(key) ||
      /-times-(reset|max)-value$/.test(key)
    ) {
      return premium
    }
  }
  return optionRequirements(ctx, key, str(value))
}
