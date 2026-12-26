import { t } from './i18n.ts'
import { consumeEffects, fireworkEffect } from './itemRecords.ts'
import { catalog, presetLabels, scopeOf, scopePath, stockRoot, type Scope } from './catalog.ts'
import { labelOf } from './labels.ts'
import { valueAt, type Key } from './structure.ts'
import { child, isSection, section, str, type NodePath, type Section } from './yaml.ts'

export interface Field {
  key: string
  title: string
  hint: string
  sample: unknown
  type?: string
  nested?: Map<string, Field>
}

export interface FormSection {
  path: NodePath
  scope: Scope
  kind: string
  data: unknown
  fields: Map<string, Field>
  names: string[]
  version: string
  config: Section
}

export const menuKinds = ['menu', 'template', 'more', 'search', 'favourite', 'itemSell']
export const itemKinds = ['item', 'display', 'thing', 'price']
export const buttonKinds = [
  'button',
  'amountButton',
  'confirmButton',
  'pageButton',
  'searchButton',
  'stateButton',
  'editButton',
  'specialButton',
]
export const productKinds = ['product', 'general']
export const logicKinds = ['actions', 'conditions', 'action', 'condition', 'customClick']
export const cardKinds = [
  'actions',
  'conditions',
  'customClick',
  'things',
  'prices',
  'variants',
  'conditionGroups',
]
export const idsOf: Record<string, string> = {
  products: 'product',
  buttons: 'button',
  previous: 'pageButton',
  next: 'pageButton',
  amountButtons: 'amountButton',
  confirmButtons: 'confirmButton',
  searchButtons: 'searchButton',
  stateButtons: 'stateButton',
  editButtons: 'editButton',
  actions: 'action',
  conditions: 'condition',
  conditionGroups: 'conditions',
  things: 'thing',
  prices: 'price',
  variants: 'display',
  contents: 'item',
  clickActions: 'customClick',
  areas: 'area',
  headers: 'header',
  attributes: 'attribute',
  elements: 'element',
  modifiers: 'modifier',
  modifierRules: 'modifierRule',
  consumeEffects: 'consumeEffect',
}

export function conditionKey(config: Section, key: string) {
  return str(child(config, 'conditions')[key + '-key']) || key + '-conditions'
}

function childKind(ctx: FormSection, key: string, value: unknown): string {
  const { kind, config, path } = ctx
  if (kind === 'language' || kind === 'glyph') return kind
  if (kind === 'config' || kind === 'global') {
    const full = [...path, key].join('.')
    switch (full) {
      case 'menu.click-event-actions':
        return 'clickActions'
      case 'menu.click-event':
        return 'click'
      case 'menu.ui':
        return 'ui'
      case 'use-times':
        return 'useTimes'
      case 'sell.multiplier.value-conditions':
        return 'conditionGroups'
      case 'sell.multiplier.value':
        return 'values'
      case 'sell.price-modifier':
        return 'modifiers'
      case 'number-display.format':
        return 'numberFormat'
    }
    return 'global'
  }
  if (kind === 'modifiers' && key === 'item-sell-menu') return 'global'
  if (kind === 'conditions' && ['meet-actions', 'not-meet-actions'].includes(key)) return 'actions'
  if (kind === 'component' && ['bundle-contents', 'charged-projectiles'].includes(key)) {
    return 'contents'
  }
  if (kind === 'component' && ['use-reminder', 'sulfur-cube-content'].includes(key)) return 'item'
  if (path.at(-1) === 'food' && key === 'convert') return 'item'
  if (path.at(-1) === 'firework' && !['colors', 'duration'].includes(key) && isSection(value)) {
    return 'fireworkEffect'
  }
  if (path.at(-1) === 'consumable' && key === 'effects') return 'consumeEffects'
  if (path.includes('component') && kind === 'detail') {
    return Array.isArray(value) ? 'list' : 'detail'
  }
  if (Object.hasOwn(idsOf, kind)) return idsOf[kind]
  if (kind === 'customClick' && !['display-name', 'buy-only', 'sell-only'].includes(key)) {
    return 'action'
  }
  if (kind === 'shop') {
    return (
      (
        {
          items: 'products',
          'general-configs': 'general',
          settings: 'settings',
          buttons: 'buttons',
        } as Record<string, string>
      )[key] ?? 'detail'
    )
  }
  if (kind === 'settings' && key === 'menu-settings') return 'template'
  if (kind === 'conditional' && key === 'conditions') return 'conditionGroups'
  if (kind === 'conditional' && key === 'value') return 'values'
  if (kind === 'random' && key === 'elements' && !Array.isArray(value)) return 'elements'
  if (kind === 'modifier' && key === 'rules') return 'modifierRules'
  if (kind === 'nbt') return 'nbtValues'
  if (
    (itemKinds.includes(kind) && key === 'nbt') ||
    (kind === 'component' && key === 'custom-data')
  ) {
    return 'nbt'
  }
  if (itemKinds.includes(kind) && key === 'plugin-enchants') return 'pluginEnchants'
  if (key === 'match-item') return 'match'
  if (itemKinds.includes(kind)) {
    if (key === 'component') return 'component'
    if (key === 'contents') return 'contents'
    if (key === 'content') return 'item'
  }
  if (['item', 'display', 'price', 'thing', 'component'].includes(kind)) {
    if (['enchants', 'stored-enchants'].includes(key)) return 'enchants'
    if (key === 'attributes') return 'attributes'
  }
  if (kind === 'ui') {
    if (key === 'layout') return 'uiLayout'
    if (key === 'products') return 'uiProducts'
    if (key === 'theme') return 'theme'
  }
  if (kind === 'uiLayout' && key === 'areas') return 'areas'
  if (kind === 'uiLayout' && key === 'header') return 'headers'
  if (kind === 'theme') return 'theme:' + key
  if (
    ['ui', 'uiProducts', 'placement', 'theme', 'uiLayout', 'uiDetail'].includes(kind) ||
    kind.startsWith('theme:')
  ) {
    return 'uiDetail'
  }
  if (menuKinds.includes(kind)) {
    const special: Record<string, string> = {
      buttons: 'buttons',
      'previous-page-item': 'previous',
      'next-page-item': 'next',
      'amount-items': 'amountButtons',
      'confirm-items': 'confirmButtons',
      'action-items': 'searchButtons',
      'state-items': 'stateButtons',
      'edit-mode-item': 'editButtons',
      'empty-item': 'specialButton',
      'no-result-item': 'specialButton',
      'confirm-button': 'specialButton',
      'display-items-padding-item': 'display',
      ui: 'ui',
      layout: 'layout',
      bedrock: 'renderer',
      dialog: 'renderer',
      arcmenu: 'renderer',
    }
    if (Object.hasOwn(special, key)) return special[key]
  }
  if (kind === 'stateButton' && ['empty-input', 'has-input'].includes(key)) return 'specialButton'
  if (key === 'ui' && (buttonKinds.includes(kind) || productKinds.includes(kind))) {
    return 'placement'
  }
  if (key === 'menu-visibility') return 'visibility'
  if (key === 'display-item' && kind !== 'renderer') {
    return isSection(value) &&
      (isSection(value.default) || Object.values(value).some(v => isSection(v) && !!v.material)) &&
      !value.material &&
      !value['hook-item']
      ? 'variants'
      : 'display'
  }
  if (['normal-display-item', 'editing-display-item', 'hidden-item'].includes(key)) return 'display'
  if (productKinds.includes(kind) || kind === 'button') {
    if (
      ['products', 'display-item', 'buy-prices', 'sell-prices'].some(
        k => conditionKey(config, k) === key,
      )
    ) {
      return 'conditionGroups'
    }
    if (key === 'products') return 'things'
    if (['prices', 'buy-prices', 'sell-prices'].includes(key)) return 'prices'
    if (key === 'click-event') return 'click'
  }
  if (/^(?:buy-|sell-)?limits$/.test(key)) return 'limits'
  if (/^(?:buy-|sell-)?limits-conditions$/.test(key)) return 'conditionGroups'
  if (/^(?:\w+-)*actions$/.test(key)) return 'actions'
  if (/^(?:\w+-)*conditions$/.test(key)) return 'conditions'
  if (Array.isArray(value)) return 'list'
  return 'detail'
}

// Keep the player perspective consistent across shop, action and menu presets.
const terms: Record<string, string> = {
  'price-mode': '价格模式',
  'product-mode': '商品模式',
  products: '商品内容',
  'buy-prices': '购买价格',
  'sell-prices': '出售价格',
  'product-conditions': '商品条件',
  'products-conditions': '商品内容条件',
  'buy-prices-conditions': '购买价格条件',
  'sell-prices-conditions': '出售价格条件',
  'display-item': '展示物品',
  'display-conditions': '展示条件',
  'display-item-conditions': '展示物品条件',
  'display-name': '显示名称',
  'add-lore': '附加物品描述',
  'buy-more': '允许选择份数',
  'default-buy-amount': '默认购买份数',
  'default-sell-amount': '默认出售份数',
  'sell-all': '全部出售',
  'hide-message': '隐藏交易提示',
  'allow-favourite': '允许收藏',
  'menu-visibility': '界面可见性',
  'buy-limits': '购买上限',
  'sell-limits': '出售上限',
  'buy-limits-conditions': '购买上限条件',
  'sell-limits-conditions': '出售上限条件',
  'shared-use-times': '共享交易次数',
  'as-sub-button': '关联主商品',
  'hook-plugin': '物品提供插件',
  'hook-item': '第三方物品 ID',
  'hook-item-type': '第三方物品类型',
  'economy-type': '货币类型',
  'match-placeholder': '余额占位符',
  'apply-conditions': '适用条件',
  'require-conditions': '交易前提',
  'give-actions': '发放动作',
  'take-actions': '扣除动作',
  'give-item': '发放物品',
  'start-apply': '起始交易次数',
  'end-apply': '截止交易次数',
  apply: '指定交易次数',
  cost: '指定次数的金额',
  'sell-all-once': '全部出售时仅执行一次',
  'multi-once': '批量交易时仅执行一次',
  'open-once': '首次打开时执行',
  'click-type': '点击方式',
  'click-event': '点击绑定',
  'click-action': '点击动作',
  size: '菜单容量',
  'general-configs': '商品默认设置',
  'menu-settings': '商店专用布局',
  'menu-type': '菜单类型',
  'buy-more-menu': '数量选择菜单',
  'buy-actions': '购买动作',
  'sell-actions': '出售动作',
  'fail-actions': '失败动作',
}
const presetNames: Record<string, string> = {
  rootShop: 'root_shop',
  rootMenu: 'root_menu',
  visibility: 'visibility_section',
  area: 'ui_area',
  header: 'ui_header',
  shopItem: 'shop_item',
  button: 'button_entry',
  limit: 'limits_section',
  clickEvent: 'click_event_section',
  singleThing: 'single_thing',
  ui: 'ui_section',
  uiPlacement: 'ui_section',
  uiProducts: 'ui_section',
  theme: 'ui_theme',
  action: 'action_entry',
  condition: 'condition_entry',
  sharedUseTimes: 'shared_use_times',
}
const defaultValue: Record<string, unknown> = {
  BOOLEAN: true,
  INTEGER: 1,
  DOUBLE: 1,
  SECTION: {},
  CONDITIONS: {},
  ACTIONS: {},
  STRING_LIST: [],
  INTEGER_LIST: [],
  RESET: '00:00:00',
  CLICK: 'LEFT',
}
const defaults: Section = {
  'price-mode': 'CLASSIC_ALL',
  'product-mode': 'CLASSIC_ALL',
  'display-item': { material: 'PAPER' },
  'economy-plugin': 'Vault',
  material: 'STONE',
  amount: 1,
  'start-apply': 0,
  'end-apply': 10,
  'max-amount': 64,
  'reset-time': '00:00:00',
  'reset-mode': 'TIMED',
  'max-sell-amount': -1,
  'default-buy-amount': 1,
  'default-sell-amount': 1,
  'menu-settings': {
    title: '{shop-name}',
    size: 27,
    layout: ['000000000', '000000000', '000000000'],
  },
  size: 27,
  'button-width': 150,
  layout: ['000000000', '000000000', '000000000'],
  columns: 2,
  'click-action': 'buy',
  'action-type': 'input-name',
  'click-type': 'LEFT',
  'fail-type': 'NOT_ENOUGH',
  get 'custom-command'() {
    return { name: 'market', description: t('打开商店') }
  },
  'shared-use-times': 'example',
  'shared-price': 'vault',
}

function valueFor(key: string, type: string) {
  if (key.endsWith('reset-mode')) return 'TIMED'
  if (key.endsWith('reset-time-format')) return 'yyyy-MM-dd HH:mm:ss'
  if (key.endsWith('reset-value')) return 0
  if (key.endsWith('max-value')) return -1
  if (key === 'layout' && type === 'STRING') return 'multi-action'
  return Object.hasOwn(defaults, key) ? defaults[key] : (defaultValue[type] ?? '')
}

export function fieldFor(key: string, sample: unknown = ''): Field {
  return { key, title: labelOf(key), hint: '', sample }
}

function addPreset(
  fields: Map<string, Field>,
  id: string,
  config: Section,
  accept?: (key: string) => boolean,
) {
  const group = id.split(':')[0]
  const name = presetNames[group] ?? id.toLowerCase()
  const lang = valueAt(presetLabels.value, ['presets', name, 'fields'])
  for (const [prop, type] of Object.entries(catalog.presets[id] ?? {})) {
    if (accept && !accept(prop)) {
      continue
    }
    const parts = prop.split('.')
    let target = fields
    let labels = lang
    if (id.startsWith('theme:')) {
      labels = child(lang, id.split(':')[1])
    }
    for (let i = 0; i < parts.length; i++) {
      const raw = parts[i]
      const key = /^(?:display-item|products|buy-prices|sell-prices)-conditions$/.test(raw)
        ? conditionKey(config, raw.slice(0, -11))
        : raw
      const end = i === parts.length - 1
      labels = child(labels, raw)
      const field = target.get(key) ?? fieldFor(key, valueFor(key, end ? type : 'SECTION'))
      const name = str(section(labels).name)
      if (name) {
        field.title = name
      }
      if (Object.hasOwn(terms, key)) {
        field.title = t(terms[key])
      }
      if (prop === 'bedrock.click-event') {
        field.title = t('基岩版点击动作')
      }
      if (group === 'action') {
        if (['x', 'y', 'z'].includes(key)) {
          field.title = t('{0} 坐标', key.toUpperCase())
        }
        if (key === 'pitch') {
          field.title = id.endsWith(':teleport') ? t('俯仰角') : t('音调')
        }
        if (key === 'amount') {
          field.title = id.endsWith(':any')
            ? t('执行动作数')
            : id.endsWith(':add_custom_placeholder')
              ? t('数值增量')
              : t('交易份数')
        }
        if (key === 'placeholder') {
          field.title = t('自定义占位符')
        }
      }
      field.hint = str(section(labels).desc, field.hint)
      if (end) {
        field.type = type
      }
      target.set(key, field)
      if (!end) {
        target = field.nested ??= new Map()
      }
    }
  }
}

function menuField(kind: string, key: string) {
  if (['shop-items', 'previous-page-item', 'next-page-item'].includes(key)) {
    return kind === 'template'
  }
  if (
    ['amount-items', 'display-items', 'display-items-padding-item', 'confirm-items'].includes(key)
  ) {
    return kind === 'more'
  }
  if (['input-item', 'input-items'].includes(key)) return kind === 'search' || kind === 'itemSell'
  if (['result-lore', 'result-item'].includes(key)) return kind === 'search' || kind === 'favourite'
  if (['edit-mode-item', 'empty-item', 'editing-result-lore', 'result-items'].includes(key)) {
    return kind === 'favourite'
  }
  if (['action-items', 'state-items', 'no-result-item'].includes(key) || key.includes('.search.')) {
    return kind === 'search'
  }
  if (['confirm-item', 'confirm-button', 'max-sell-amount'].includes(key)) {
    return kind === 'itemSell'
  }
  if (kind === 'more' && /^(dynamic-layout|conditions|custom-command)/.test(key)) return false
  if (
    ['more', 'itemSell'].includes(kind) &&
    /^(ui|dialog\.|arcmenu\.|bedrock\.|content)/.test(key)
  ) {
    return kind === 'more' && key === 'dialog.enabled'
  }
  return true
}

const special: Record<string, Section> = {
  modifiers: {},
  modifier: { enabled: true, type: 'durability' },
  modifierRule: { operation: 'MULTIPLY', value: 1, 'match-item': {} },
  get customClick() {
    return { 'display-name': t('自定义动作'), 'buy-only': false, 'sell-only': false }
  },
  get match() {
    return { material: ['DIAMOND'], 'has-name': true, 'contains-lore': [t('稀有')] }
  },
  element: { rate: 1, conditions: {} },
  values: { default: '1' },
  attribute: {
    type: 'minecraft:attack_damage',
    name: 'ultimateshop:bonus',
    amount: 1,
    operation: 'ADD_NUMBER',
    slot: 'HAND',
  },
  stateButton: { 'empty-input': {}, 'has-input': {}, 'menu-visibility': {}, ui: {} },
  nbt: { byte: {}, short: {}, int: {}, long: {}, float: {}, double: {}, string: {} },
  editButton: {
    slot: 0,
    'normal-display-item': { material: 'PAPER' },
    'editing-display-item': { material: 'PAPER' },
    ui: {},
  },
  specialButton: { 'display-item': { material: 'PAPER' }, ui: {} },
  settings: { 'buy-more': true },
  searchButton: { ui: {} },
  item: {
    'hook-item-type': '',
    'display-name': '',
    sprite: '',
    'stored-enchants': {},
    'custom-model-data': 1,
  },
  conditions: { 'not-meet-actions': {} },
  shared: { limits: {}, 'limits-conditions': {} },
  random: { 'time-format': 'yyyy-MM-dd HH:mm:ss' },
  custom: { 'reset-mode': 'TIMED', 'reset-time': '00:00:00', 'time-format': 'yyyy-MM-dd HH:mm:ss' },
}

// SingleThing stores both formats at the same YAML level. Quantities belong to the trade.
const itemFormatKeys = new Set([
  ...Object.keys(catalog.item),
  ...Object.keys(special.item),
  'item',
  'nbt',
  'plugin-enchants',
  'change-item',
])

export function isItemField(key: Key) {
  return (
    typeof key === 'string' &&
    itemFormatKeys.has(key) &&
    !['amount', 'min-amount', 'max-amount'].includes(key)
  )
}

function createFields(ctx: FormSection, inherited?: Field) {
  const { kind, path, data, config, scope, fields, version } = ctx

  function from(example: unknown) {
    for (const [key, sample] of Object.entries(section(example))) {
      const prev = fields.get(key)
      if (!prev) {
        fields.set(key, fieldFor(key, sample))
      } else {
        fields.set(key, { ...prev, sample })
      }
    }
  }

  function preset(name: string, accept?: (key: string) => boolean) {
    addPreset(fields, name, config, accept)
  }

  if (
    !path.length &&
    scope.template &&
    !['shop', 'item', 'price', 'shared'].includes(kind) &&
    !menuKinds.includes(kind)
  ) {
    from(stockRoot(scopePath(scope)))
  }
  const dynamic = Object.hasOwn(idsOf, kind) && !['modifiers', 'areas', 'headers'].includes(kind)
  if (
    !dynamic &&
    ![
      'enchants',
      'values',
      'action',
      'condition',
      'customClick',
      'item',
      'thing',
      'price',
      'display',
      'attribute',
      'component',
    ].includes(kind)
  ) {
    from(inherited?.sample)
  }
  if (inherited?.nested) {
    for (const [key, field] of inherited.nested) {
      fields.set(key, { ...field, sample: fields.get(key)?.sample ?? field.sample })
    }
  }
  if (Object.hasOwn(special, kind)) {
    from(special[kind])
  }
  if (kind === 'shop') {
    preset('rootShop')
  }
  if (menuKinds.includes(kind)) {
    const menu = scope.id === 'shop' ? 'template' : scope.id
    const sample = stockRoot(
      scopePath(scope.id === 'shop' ? scopeOf('menus/shop_menu_templates/example.yml') : scope),
    )
    const { buttons: _buttons, layout: _layout, ui: _ui, ...others } = sample
    from(
      Object.fromEntries(
        Object.entries(others).filter(
          ([key]) => !isSection(others[key]) || ['bedrock', 'arcmenu', 'dialog'].includes(key),
        ),
      ),
    )
    preset('rootMenu', key => menuField(menu, key))
    if (['search', 'favourite', 'itemSell'].includes(kind)) {
      from({ 'menu-type': kind === 'itemSell' ? 'item-sell' : kind })
    }
  }
  if (kind === 'product' || kind === 'general') {
    preset('shopItem')
    from({ prices: {} })
  }
  if (kind === 'button') {
    preset('button', key => !['more', 'itemSell'].includes(scope.id) || !/^(ui|dialog\.)/.test(key))
  }
  if (kind === 'stick' || kind === 'chest') {
    from({ infinite: true })
  }
  if (kind === 'pageButton') {
    preset('SHOP_PAGE_BUTTON')
    from({ 'hidden-item': { material: 'GRAY_STAINED_GLASS_PANE' } })
    from({
      [path.at(-2) === 'previous-page-item' ? 'hide-on-first-page' : 'hide-on-last-page']: true,
    })
  }
  if (kind === 'amountButton') {
    preset('BUY_MORE_AMOUNT')
  }
  if (kind === 'confirmButton') {
    preset('BUY_MORE_CONFIRM')
  }
  if (kind === 'searchButton') {
    preset('SEARCH_ACTION')
  }
  if (kind === 'visibility') {
    preset('visibility', key => {
      if (['more', 'itemSell'].includes(scope.id)) return key === 'inventory'
      return key !== 'ore' || !['search', 'favourite'].includes(scope.id)
    })
  }
  if (kind === 'click') {
    preset('clickEvent')
    const custom = child(child(config, 'menu'), 'click-event-actions')
    from(Object.fromEntries(['add-favourite', ...Object.keys(custom)].map(k => [k, 'LEFT'])))
  }
  if (kind === 'limits') {
    preset('limit')
  }
  if (kind === 'settings') {
    from({ 'custom-command': defaults['custom-command'] })
  }
  if (kind === 'shared') {
    preset('sharedUseTimes')
  }
  if (kind === 'useTimes') {
    preset('GLOBAL_USE_TIMES')
  }
  if (kind === 'action' || kind === 'condition') {
    preset(kind)
    const type = str(section(data).type, kind === 'action' ? 'message' : 'permission')
    preset(kind + ':' + type, key => type !== 'entity_spawn' || key !== 'level')
    if (type === 'buy_more_menu') {
      from({ 'buy-more-menu': { menu: 'buy-more', 'max-amount': 64 } })
    }
  }
  if (itemKinds.includes(kind)) {
    if (kind === 'thing' || kind === 'price') {
      preset(
        'singleThing',
        key =>
          kind === 'price' || !['shared-price', 'apply', 'start-apply', 'end-apply'].includes(key),
      )
      from({ 'max-sell-amount': -1 })
      if (kind === 'price') {
        from({ cost: [] })
      }
    }
    from(catalog.item)
    from({ nbt: {}, 'plugin-enchants': {}, 'change-item': {} })
    from({
      firework: section(data).material === 'FIREWORK_STAR' ? fireworkEffect : { 1: fireworkEffect },
    })
    const amount = fields.get('amount')!
    amount.title =
      kind === 'price'
        ? t('每份费用或奖励')
        : kind === 'thing'
          ? t('每份数量')
          : kind === 'display'
            ? t('展示数量')
            : t('物品数量')
    from({
      material: 'STONE',
      name: t('新物品'),
      amount: 1,
      lore: [],
      component: {},
      enchants: {},
      'stored-enchants': {},
      flags: [],
      attributes: [],
      contents: {},
      'hook-plugin': 'ItemsAdder',
      'hook-item': '',
      'hook-item-type': '',
      skull: '',
      sprite: '',
    })
  }
  if (kind === 'fireworkEffect') {
    from(fireworkEffect)
  }
  if (kind === 'component') {
    from(catalog.components[version])
    from({ 'custom-data': {} })
  }
  if (kind === 'display' || kind === 'item') {
    from({ bedrock: { icon: '', 'extra-line': '', hide: false } })
  }
  if (kind === 'attribute' && path.includes('component')) {
    const example = catalog.components[version].attributes
    if (Array.isArray(example)) {
      from(example[0])
    }
    if (['TEXT', 'OVERRIDE'].includes(str(section(data)['display-mode']))) {
      from({ 'display-text': '' })
    }
  }
  if (path.at(-1) === 'consumable' && fields.has('effects')) {
    fields.get('effects')!.title = t('使用后触发的效果')
  }
  if (kind === 'consumeEffect') {
    const type = str(section(data).type, str(path.at(-1)))
    from({ type: Object.hasOwn(consumeEffects, type) ? type : 'apply-effect' })
    if (Object.hasOwn(consumeEffects, type)) {
      from(consumeEffects[type])
    }
  }
  if (kind === 'modifier') {
    const price = child(child(stockRoot('config.yml'), 'sell'), 'price-modifier')
    const type = str(section(data).type)
    const existing = Object.values(price).find(v => section(v).type === type)
    from(existing)
    if (type === 'durability') {
      from({ 'minimum-price': 1 })
    }
  }
  if (kind === 'ui') {
    from(stockRoot('ui/classic.yml'))
    preset('ui', key => !['search', 'favourite'].includes(scope.id) || key !== 'renderers.ore')
    if (['search', 'favourite'].includes(scope.id)) {
      const renders = fields.get('renderers')!
      renders.sample = { arcmenu: child(renders.sample, 'arcmenu') }
    }
  }
  if (kind === 'placement') {
    preset('uiPlacement')
  }
  if (kind === 'uiProducts') {
    preset('uiProducts')
  }
  if (kind === 'ui') {
    fields.get('products')!.title = t('商品默认样式')
  }
  if (kind === 'header' || kind === 'area' || kind === 'theme' || kind.startsWith('theme:')) {
    preset(kind)
  }
  if (kind === 'global') {
    if (path.join('.') === 'menu.bedrock') {
      from({ 'click-event': 'select-amount' })
    }
    if (path.join('.') === 'placeholder') {
      from({ status: { 'can-used-everywhere': true } })
    }
    if (path.join('.') === 'placeholder.sell-chest') {
      from({ infinite: '{lang}' })
    }
  }
}

export function sectionFor(
  file: string,
  root: Section,
  path: NodePath,
  config: Section = stockRoot('config.yml'),
  version = '1.21.11',
) {
  const scope = scopeOf(file)
  let kind = scope.id
  if (kind === 'menu' && root['menu-type']) {
    const menu = str(root['menu-type']).toLowerCase().replace('_', '-')
    if (['search', 'favourite', 'favorite', 'item-sell'].includes(menu)) {
      kind = menu === 'item-sell' ? 'itemSell' : menu === 'search' ? 'search' : 'favourite'
    }
  }
  let ctx: FormSection = {
    scope,
    data: root,
    config,
    path: [],
    fields: new Map(),
    kind,
    names: [],
    version,
  }
  createFields(ctx)
  for (const segment of path) {
    const key = String(segment)
    const field = ctx.fields.get(key)
    const data = valueAt(ctx.data, [segment])
    const name = field?.title ?? (typeof segment === 'number' ? '#' + (segment + 1) : key)
    ctx = {
      ...ctx,
      kind: childKind(ctx, key, data),
      path: [...ctx.path, segment],
      data,
      fields: new Map(),
      names: [...ctx.names, name],
    }
    createFields(ctx, field)
  }
  return ctx
}

export function describe(ctx: FormSection, key: Key, value: unknown) {
  const spec = ctx.fields.get(String(key))
  if (spec) return spec
  if (typeof key === 'number') return fieldFor('#' + (key + 1), value)
  const field = fieldFor(key, value)
  if (Object.hasOwn(idsOf, ctx.kind) || ctx.kind === 'language') {
    field.title = key
  }
  return field
}
