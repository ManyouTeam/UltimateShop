import { localizedLabels, t } from './i18n.ts'
import { resetLabels } from './reset.ts'
import { consumeEffects, type ItemRecord } from './itemRecords.ts'
import { actionNames, catalog, clickTypes, conditionNames, economies, scopeOf } from './catalog.ts'
import { companion, fileId, type ConfigFile } from './files.ts'
import { itemKinds, productKinds, type Field, type FormSection } from './schema.ts'
import { child, isSection, section, str } from './yaml.ts'
import { type Key } from './structure.ts'

export type InputType =
  | 'switch'
  | 'number'
  | 'quantity'
  | 'formula'
  | 'percent'
  | 'text'
  | 'long'
  | 'rich'
  | 'combination'
  | 'select'
  | 'reference'
  | 'material'
  | 'color'
  | 'reset'
  | 'clicks'
  | 'decimal'
  | 'password'
  | 'compound'
  | 'expression'
  | 'hook'
  | 'command'
  | 'record'
  | 'probability'

export interface InputSpec {
  type: InputType
  options?: string[]
  labels?: Record<string, string>
  target?: string
  hint?: string
  unit?: string
  record?: ItemRecord
}

const alignments = ['left', 'center', 'right']
export const colorNames = [
  'WHITE',
  'ORANGE',
  'MAGENTA',
  'LIGHT_BLUE',
  'YELLOW',
  'LIME',
  'PINK',
  'GRAY',
  'LIGHT_GRAY',
  'CYAN',
  'PURPLE',
  'BLUE',
  'BROWN',
  'GREEN',
  'RED',
  'BLACK',
]
const fishPatterns = [
  'KOB',
  'SUNSTREAK',
  'SNOOPER',
  'DASHER',
  'BRINELY',
  'SPOTTY',
  'FLOPPER',
  'STRIPEY',
  'GLITTER',
  'BLOCKFISH',
  'BETTY',
  'CLAYFISH',
]
const potionTypes = [
  'WATER',
  'MUNDANE',
  'THICK',
  'AWKWARD',
  'NIGHT_VISION',
  'LONG_NIGHT_VISION',
  'INVISIBILITY',
  'LONG_INVISIBILITY',
  'LEAPING',
  'LONG_LEAPING',
  'STRONG_LEAPING',
  'FIRE_RESISTANCE',
  'LONG_FIRE_RESISTANCE',
  'SWIFTNESS',
  'LONG_SWIFTNESS',
  'STRONG_SWIFTNESS',
  'SLOWNESS',
  'LONG_SLOWNESS',
  'STRONG_SLOWNESS',
  'WATER_BREATHING',
  'LONG_WATER_BREATHING',
  'HEALING',
  'STRONG_HEALING',
  'HARMING',
  'STRONG_HARMING',
  'POISON',
  'LONG_POISON',
  'STRONG_POISON',
  'REGENERATION',
  'LONG_REGENERATION',
  'STRONG_REGENERATION',
  'STRENGTH',
  'LONG_STRENGTH',
  'STRONG_STRENGTH',
  'WEAKNESS',
  'LONG_WEAKNESS',
  'LUCK',
  'TURTLE_MASTER',
  'LONG_TURTLE_MASTER',
  'STRONG_TURTLE_MASTER',
  'SLOW_FALLING',
  'LONG_SLOW_FALLING',
  'WIND_CHARGED',
  'WEAVING',
  'OOZING',
  'INFESTED',
]
const plugins = [
  'EcoItems',
  'EcoArmor',
  'MMOItems',
  'ItemsAdder',
  'Oraxen',
  'MythicMobs',
  'eco',
  'NeigeItems',
  'ExecutableItems',
  'Nexo',
  'CraftEngine',
]
export const clickLabels: Record<string, string> = localizedLabels({
  LEFT: '左键',
  RIGHT: '右键',
  SHIFT_LEFT: 'Shift + 左键',
  SHIFT_RIGHT: 'Shift + 右键',
  MIDDLE: '中键',
  DROP: '丢弃',
  CONTROL_DROP: 'Ctrl + 丢弃',
  SWAP_OFFHAND: '交换副手',
  DOUBLE_CLICK: '双击',
  NUMBER_KEY: '数字键',
  WINDOW_BORDER_LEFT: '窗口外左键',
  WINDOW_BORDER_RIGHT: '窗口外右键',
  CREATIVE: '创造模式',
  UNKNOWN: '未知',
})
export const comparisons: Record<string, string> = localizedLabels({
  '>=': '大于等于',
  '>': '大于',
  '=': '数值相等',
  '<': '小于',
  '<=': '小于等于',
  '==': '文本相同',
  '!=': '文本不同',
  '*=': '左侧包含右侧',
  '=*': '右侧包含左侧',
  '!*=': '左侧不含右侧',
  '!=*': '右侧不含左侧',
})
const flags = [
  'HIDE_ENCHANTS',
  'HIDE_ATTRIBUTES',
  'HIDE_UNBREAKABLE',
  'HIDE_DESTROYS',
  'HIDE_PLACED_ON',
  'HIDE_ADDITIONAL_TOOLTIP',
  'HIDE_DYE',
  'HIDE_ARMOR_TRIM',
  'HIDE_STORED_ENCHANTS',
]
const byName: Record<string, string[]> = {
  'text-align': alignments,
  align: alignments,
  'debuild-item-method': ['COMPONENT', 'LEGACY'],
  'hook-item-method': ['DEFAULT', 'ITEMBRIDGE'],
  'sell-method': ['Bukkit', 'ItemFormat'],
  'give-method': ['BUKKIT', 'SMART'],
  'check-method': ['FLOODGATE', 'UUID'],
  'fail-type': catalog.failTypes,
  appearance: ['card', 'button'],
  direction: ['vertical', 'horizontal'],
  rarity: ['COMMON', 'UNCOMMON', 'RARE', 'EPIC'],
  'action-type': ['input-name', 'search-name', 'clear-search', 'none'],
  'pattern-color': colorNames,
  'tropical-fish-base-color': colorNames,
  'tropical-fish-pattern-color': colorNames,
  'axolotl-variant': ['LUCY', 'WILD', 'GOLD', 'CYAN', 'BLUE'],
  'tropical-fish-pattern': fishPatterns,
  'cushion-color': colorNames,
}
const configOptions: Record<string, string[]> = {
  'menu.force-ui.type': ['inventory', 'arcmenu', 'dialog', 'ore', 'item-action-list', 'form'],
  'sell.sell-chest.hologram.plugin': ['DecentHolograms', 'CMI', 'FancyHolograms'],
  'sell.multiplier.mode': ['MAX', 'STACK'],
  'log-transaction.storage': ['file', 'database'],
}

export function clickActions(config: Record<string, unknown>) {
  return [
    ...new Set([
      'select-amount',
      'buy',
      'sell',
      'buy-or-sell',
      'sell-all',
      'add-favourite',
      'none',
      ...Object.keys(child(child(config, 'menu'), 'click-event-actions')),
    ]),
  ]
}

function select(options: string[], labels?: Record<string, string>): InputSpec {
  return { type: 'select', options, labels }
}

function choice(options: string[], labels?: Record<string, string>): InputSpec {
  return { type: 'reference', options, labels }
}

export function vanilla(id: string, upper = false, prefix = '') {
  const labels = Object.fromEntries(
    Object.entries(catalog.vanilla[id]).map(([k, v]) => [
      prefix + (upper ? k.toUpperCase() : k),
      v,
    ]),
  )
  return { type: 'reference' as const, options: Object.keys(labels), labels }
}

function isDynamic(key: string, kind: string, type: string) {
  if (kind === 'limits' || key.endsWith('-reset-value') || key.endsWith('-max-value')) return true
  if (['price', 'thing'].includes(kind) && ['amount', 'max-sell-amount'].includes(key)) return true
  if (kind === 'action') {
    if (type === 'add_custom_placeholder' && key === 'amount') return true
    if (['x', 'y', 'z', 'offset-x', 'offset-y', 'offset-z', 'speed'].includes(key)) return true
  }
  return false
}

export function inputFor(
  ctx: FormSection,
  key: Key,
  field: Field,
  value: unknown,
  files: ConfigFile[],
  root: Record<string, unknown>,
): InputSpec {
  const { scope, kind, path, config } = ctx
  const k = String(key)
  const owner = section(ctx.data)
  const full = [...path, k].join('.')
  const parent = path.at(-1)
  const type = str(owner.type)
  const component = path.includes('component')
  const record = (record: ItemRecord): InputSpec => ({ type: 'record', record })
  const reference = (...scopes: string[]): InputSpec => {
    const targets = files.filter(f => scopes.includes(scopeOf(f.path).id))
    return {
      ...choice(targets.map(f => fileId(f.path))),
      target: targets.find(f => fileId(f.path) === str(value))?.path,
    }
  }
  const plain = (type: InputType, hint?: string): InputSpec => ({ type, hint })
  if (isSection(value) || Array.isArray(value)) return plain('compound')
  if (kind === 'language') {
    return typeof value === 'string'
      ? plain('rich')
      : typeof value === 'boolean'
        ? plain('switch')
        : plain('number')
  }
  if (kind === 'glyph' || kind === 'enchants') return plain('number')
  if (productKinds.includes(kind) && ['price-mode', 'product-mode'].includes(k)) {
    return plain('combination')
  }
  if (k === 'password' || (k === 'uri' && parent === 'redis')) return plain('password')
  if (typeof value === 'boolean') return plain('switch')
  if (typeof key === 'number') {
    if (parent === 'effects') return record(path.at(-2) === 'food' ? 'foodEffect' : 'effect')
    if (parent === 'suspicious-stew-effects') return record('stew')
    if (parent === 'patterns' || parent === 'banner-patterns') return record('pattern')
    if (parent === 'rules' && path.at(-2) === 'tool') return record('tool')
    if (parent === 'entities' || parent === 'allowed-entities') {
      return vanilla('entity', false, component ? 'minecraft:' : '')
    }
    if (parent === 'lines' && component) return plain('rich')
  }
  if ((parent === 'bedrock' && k === 'icon') || k === 'bedrock-icon') return record('image')
  if (k === 'hook-item' && owner['hook-plugin'] === 'MMOItems' && !owner['hook-item-type']) {
    return record('hook')
  }
  if (k === 'hook-item' && owner['hook-plugin'] === 'CraftEngine') {
    return record(config['hook-item-method'] === 'ITEMBRIDGE' ? 'namespace' : 'hook')
  }
  if (
    (k === 'material' && parent !== 'trim') ||
    (parent === 'material' && path.includes('match-item'))
  ) {
    return plain('material')
  }
  if (kind === 'nbtValues') return plain(parent === 'string' ? 'text' : 'number')
  if (kind === 'pluginEnchants') return plain('quantity')
  if (k === 'hook-plugin') {
    return choice(config['hook-item-method'] === 'ITEMBRIDGE' ? catalog.bridge : plugins)
  }
  if (k === 'hook-item') return plain('hook', t('第三方物品 ID'))
  if (k === 'economy-plugin') return choice(economies)
  if (k === 'economy-type') {
    return owner['economy-plugin']
      ? plain('text', t('货币 ID'))
      : choice(['exp', 'levels'], { exp: t('经验点数'), levels: t('经验等级') })
  }
  if (k === 'shared-price') return reference('price')
  if (k === 'shared-use-times' || k === 'use-times-group') return reference('shared')
  if (k === 'shop' || parent === 'black-shops') return reference('shop')
  if (k === 'menu') {
    if (kind === 'settings') return reference('template')
    if (path.includes('buy-more-menu')) return reference('more')
    if (path.includes('item-sell-menu')) return reference('itemSell', 'menu')
    if (type.endsWith('_favourite')) return reference('favourite', 'menu')
    return reference('menu', 'favourite', 'search', 'itemSell')
  }
  if (parent === 'menu' && path.includes('search-gui')) return reference('search', 'menu')
  if (parent === 'menu' && path.includes('favourite-gui')) return reference('favourite', 'menu')
  if (k === 'style' && kind === 'theme:decorations') {
    return select(['frame', 'corners', 'both', 'none'])
  }
  if (k === 'style' && (kind === 'ui' || parent === 'force-ui')) return reference('ui')
  if (k === 'language' && parent === 'config-files') return reference('language')
  if (k === 'placeholder' && type === 'add_custom_placeholder') return reference('custom')
  if (['buy-placeholder', 'sell-placeholder'].includes(k)) return reference('conditional')
  if (k === 'item' && owner.shop) {
    const other = str(owner.shop)
    const target = other === '{shop}' ? root : companion(files, 'shops/' + other + '.yml')
    return choice(['{item}', ...Object.keys(child(target, 'items'))])
  }
  if (k === 'as-sub-button') {
    return choice(Object.keys(child(root, 'items')).filter(id => id !== parent))
  }
  if (k === 'area') {
    const local = child(child(child(root, 'settings'), 'menu-settings'), 'ui')
    const areas = child(child(root.ui ?? local, 'layout'), 'areas')
    return choice([...new Set([...Object.keys(areas), 'content', 'sidebar', 'footer'])])
  }
  if (kind === 'click') return { ...select(clickTypes, clickLabels), type: 'clicks' }
  if (k === 'click-type') {
    if (parent === 'sell-stick') return select(['LEFT', 'RIGHT', 'LEFT;;RIGHT'], clickLabels)
    return select(clickTypes, clickLabels)
  }
  if (
    ['click-event', 'click-action', 'right-click-action'].includes(k) ||
    (parent === 'primary' && path.includes('actions'))
  ) {
    return choice(clickActions(config))
  }
  if (k === 'type') {
    if (kind === 'action') return select(catalog.actions, actionNames)
    if (kind === 'condition') return select(catalog.conditions, conditionNames)
    if (kind === 'area') return select(['grid', 'stack', 'free'])
    if (kind === 'custom') return select(['default', 'number'])
    if (kind === 'modifier') return select(['durability', 'lore', 'nbt', 'match_item'])
    if (kind === 'attribute') return vanilla('attribute', !component, component ? 'minecraft:' : '')
    if (kind === 'consumeEffect') {
      return select(Object.keys(consumeEffects), {
        'apply-effect': t('施加药水效果'),
        'play-sound': t('播放声音'),
        'random-teleport': t('随机传送'),
        'clear-effect': t('清除全部效果'),
      })
    }
    if (parent === 'firework' || kind === 'fireworkEffect') {
      return select(['BALL', 'BALL_LARGE', 'STAR', 'BURST', 'CREEPER'])
    }
  }
  if (kind === 'attribute' || parent === 'equippable') {
    if (k === 'slot') {
      return choice(
        kind === 'attribute' && component
          ? [
              'any',
              'mainhand',
              'offhand',
              'hand',
              'feet',
              'legs',
              'chest',
              'head',
              'armor',
              'saddle',
            ]
          : ['HAND', 'OFF_HAND', 'HEAD', 'CHEST', 'LEGS', 'FEET', 'BODY', 'SADDLE'],
      )
    }
    if (k === 'operation') return select(['ADD_NUMBER', 'ADD_SCALAR', 'MULTIPLY_SCALAR_1'])
    if (k === 'display-mode') return select(['RESET', 'HIDDEN', 'OVERRIDE'])
  }
  if (k === 'animation' && parent === 'consumable') {
    return choice([
      'EAT',
      'DRINK',
      'NONE',
      'BLOCK',
      'BOW',
      'BRUSH',
      'CROSSBOW',
      'SPEAR',
      'SPYGLASS',
      'TOOT_HORN',
    ])
  }
  if (k === 'probability' && kind === 'consumeEffect') return plain('probability')
  if (k === 'color' && ['sign-text-front', 'sign-text-back'].includes(str(parent))) {
    return select(colorNames)
  }
  if (k === 'material' && parent === 'trim') {
    return vanilla('trim_material', !component, component ? 'minecraft:' : '')
  }
  if (k === 'pattern') {
    return parent === 'trim'
      ? vanilla('trim_pattern', !component, component ? 'minecraft:' : '')
      : choice(fishPatterns)
  }
  if (k === 'damage-type' && component) return vanilla('damage_type', false, 'minecraft:')
  if (k === 'song') return vanilla('jukebox_song', !component, component ? 'minecraft:' : '')
  if (k === 'music') return vanilla('instrument', !component, component ? 'minecraft:' : '')
  if (k === 'operation' && kind.startsWith('modifier')) {
    return select(kind === 'modifierRule' ? ['ADD', 'MULTIPLY'] : ['SET', 'MULTIPLY'])
  }
  if (kind === 'modifier' && k === 'value-type') {
    return select(['AUTO', 'BYTE', 'SHORT', 'INT', 'LONG', 'FLOAT', 'DOUBLE', 'STRING'])
  }
  if (k === 'mode' && kind === 'conditional') return select(['DEFAULT', 'MAX', 'MIN'])
  if (k === 'mode' && kind === 'modifier') return select(['STACK', 'MAX', 'MIN'])
  if (k === 'rule' && kind === 'condition') return select(Object.keys(comparisons), comparisons)
  if (k === 'menu-type') {
    return kind === 'condition'
      ? select(catalog.menuTypes)
      : select(['search', 'favourite', 'item-sell'])
  }
  if (k === 'layout' && parent === 'dialog') {
    return select(
      ['search', 'favourite'].includes(scope.id) || kind !== 'renderer'
        ? ['multi-action', 'item-action-list']
        : ['multi-action', 'item-action-list', 'ore'],
    )
  }
  if (
    k === 'size' &&
    typeof value !== 'object' &&
    (typeof value === 'number' || typeof value === 'bigint' || Array.isArray(owner.layout))
  ) {
    return select(['9', '18', '27', '36', '45', '54'])
  }
  if (k.endsWith('reset-mode')) return select(catalog.resetModes, resetLabels)
  if (k.endsWith('reset-time')) return plain('reset')
  if (k.endsWith('time-format')) {
    return choice(['yyyy-MM-dd HH:mm:ss', 'yyyy-MM-dd', 'HH:mm:ss', 'yyyy/MM/dd HH:mm:ss'])
  }
  if (scope.id === 'config' && Object.hasOwn(configOptions, full)) {
    return select(configOptions[full])
  }
  if (Object.hasOwn(byName, k)) return select(byName[k])
  if (k === 'biome') return vanilla('biome', true)
  if (k === 'spawner' || (k === 'entity' && type === 'entity_spawn')) return vanilla('entity', true)
  if (k === 'potion' && kind === 'action') return vanilla('effect')
  if (k === 'base-effect') {
    return choice(
      potionTypes,
      Object.fromEntries(
        potionTypes.map(id => [
          id,
          catalog.vanilla.potion[id.replace(/^(STRONG|LONG)_/, '').toLowerCase()],
        ]),
      ),
    )
  }
  if (k === 'sound' || k.endsWith('-sound')) {
    return vanilla('sound', false, component ? 'minecraft:' : '')
  }
  if (k === 'particle') return vanilla('particles', true)
  if (k === 'world') return choice(['world', 'world_nether', 'world_the_end'])
  if (parent === 'flags') return choice(flags)
  if (kind === 'numberFormat' && ['decimal', 'integer'].includes(k)) return plain('decimal')
  if (k === 'rate' && type === 'chance') {
    return plain(Number.isFinite(Number(value)) ? 'percent' : 'formula')
  }
  if (isDynamic(k, kind, type)) return plain('formula')
  if (k === 'amount' && (itemKinds.includes(kind) || ['buy', 'sell', 'any'].includes(type))) {
    return plain('quantity')
  }
  if (['default-buy-amount', 'default-sell-amount'].includes(k)) return plain('quantity', '1–9999')
  if (
    (kind === 'condition' && ['placeholder', 'value'].includes(k)) ||
    k === 'match-placeholder' ||
    kind === 'values'
  ) {
    return plain('expression')
  }
  if (k === 'command') return plain('command', t('不带开头的 /'))
  if (
    ['display-text', 'extra-line'].includes(k) ||
    (['buttons', 'price-extra-line'].includes(str(parent)) && !isSection(value))
  ) {
    return plain('rich')
  }
  if (path.includes('colors') && ['base', 'fade'].includes(str(parent))) return plain('color')
  if (
    (path.includes('theme') && typeof value === 'string') ||
    k === 'color' ||
    k === 'leather-color' ||
    parent === 'color'
  ) {
    return plain('color')
  }
  if (
    ['lore', 'add-lore', 'result-lore', 'editing-result-lore', 'holograms'].includes(str(parent)) ||
    [
      'message',
      'title',
      'main-title',
      'sub-title',
      'shop-name',
      'item-name',
      'display-name',
      'content',
      'description',
      'text',
    ].includes(k) ||
    (k === 'name' && parent !== 'custom-command' && kind !== 'attribute') ||
    (k === 'placeholder' && kind !== 'condition')
  ) {
    return plain('rich')
  }
  if (
    ['skull', 'skull-meta', 'nbt', 'data', 'texture', 'base64'].includes(k) ||
    str(value).includes('\n') ||
    str(value).length > 90
  ) {
    return plain('long')
  }
  if (
    field.type === 'INTEGER' ||
    field.type === 'DOUBLE' ||
    ['number', 'bigint'].includes(typeof value) ||
    parent === 'apply'
  ) {
    const unit =
      /(?:ticks?|interval)$/.test(k) || ['stay', 'fade-in', 'fade-out', 'time'].includes(k)
        ? t('游戏刻')
        : undefined
    return { type: 'number', unit }
  }
  if (
    (k === 'value' && kind === 'modifierRule') ||
    (k === 'amount' && productKinds.includes(kind))
  ) {
    return plain('formula')
  }
  return plain('text')
}
