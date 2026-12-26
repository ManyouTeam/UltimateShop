import { t } from './i18n.ts'
import { consumeEffects, fireworkEffect } from './itemRecords.ts'
import type { Document } from 'yaml'
import { actionNames, catalog, conditionNames } from './catalog.ts'
import { money } from './prices.ts'
import { newButton, newProduct } from './edits.ts'
import { type FormSection } from './schema.ts'
import { nextKey, replaceValue, valueAt } from './structure.ts'
import { child, isSection, put, section, str, type NodePath, type Section } from './yaml.ts'

export type RuleKind = 'action' | 'condition'
const position = { world: 'world', x: 0, y: 80, z: 0 }
const product = { shop: '{shop}', item: '{item}' }
const favourite = { ...product, menu: 'favourite' }

function actionOptions(): Record<string, Section> {
  return {
    message: { message: t('欢迎光临！') },
    action_bar: { message: t('操作成功') },
    announcement: { message: t('商店已开放') },
    title: {
      'main-title': t('商店'),
      'sub-title': t('欢迎光临'),
      'fade-in': 10,
      stay: 50,
      'fade-out': 10,
    },
    particle: {
      particle: 'FLAME',
      count: 10,
      'offset-x': 0,
      'offset-y': 1,
      'offset-z': 0,
      speed: 0.1,
    },
    sound: { sound: 'block.note_block.pling', volume: 1, pitch: 1 },
    effect: {
      potion: 'speed',
      duration: 200,
      level: 1,
      ambient: true,
      particles: true,
      icon: true,
    },
    console_command: { command: '' },
    op_command: { command: '' },
    player_command: { command: '' },
    teleport: position,
    entity_spawn: { entity: 'COW', ...position },
    mythicmobs_spawn: { entity: '', ...position, level: 1 },
    open_menu: { menu: 'main' },
    shop_menu: { shop: '' },
    back: { menu: 'main' },
    buy_more_menu: product,
    buy: { ...product, amount: 1 },
    sell: { ...product, amount: 1, 'sell-all': false },
    chance: { rate: 50, actions: {} },
    delay: { time: 20, actions: {} },
    any: { amount: 1, actions: {} },
    conditional: { conditions: {}, actions: {} },
    connect: { server: '' },
    prompt: {
      description: t('请输入内容'),
      actions: {},
      'cancel-actions': {},
      'reopen-on-submit': false,
      'reopen-on-cancel': true,
    },
    toggle_favourite: favourite,
    add_favourite: favourite,
    remove_favourite: favourite,
    add_custom_placeholder: { placeholder: '', amount: '{amount}' },
  }
}

const conditionOptions: Record<string, Section> = {
  biome: { biome: 'PLAINS' },
  menu: { menu: 'main' },
  menu_type: { 'menu-type': 'Shop' },
  permission: { permission: 'shop.vip' },
  placeholder: { placeholder: '%vault_eco_balance%', rule: '>=', value: '100' },
  world: { world: 'world' },
  any: { conditions: {} },
  not: { conditions: {} },
}

export function newRule(kind: RuleKind, type: string) {
  const source = kind === 'action' ? actionOptions() : conditionOptions
  return { type, ...(Object.hasOwn(source, type) ? source[type] : {}) }
}

export function changeRule(doc: Document, ctx: FormSection, type: string) {
  const kind = ctx.kind as RuleKind
  const data = section(ctx.data)
  const before = str(data.type)
  const old = catalog.presets[kind + ':' + before] ?? {}
  const fresh = newRule(kind, type)
  const allowed = { ...catalog.presets[kind + ':' + type], ...fresh }
  for (const key of Object.keys(old)) {
    if (!Object.hasOwn(allowed, key)) {
      put(doc, [...ctx.path, key], undefined)
    }
  }
  for (const [key, value] of Object.entries(fresh)) {
    if (key === 'type' || !Object.hasOwn(data, key)) {
      put(doc, [...ctx.path, key], value)
    }
  }
}

export interface Recipe {
  name: string
  icon: string
  value: unknown
  base?: string
  detail?: string
}

export function recipes(ctx: FormSection): Recipe[] {
  const kind = ctx.kind
  if (ctx.path.at(-1) === 'firework' && !section(ctx.data).colors) {
    return [{ name: t('烟花效果'), icon: 'particle', value: fireworkEffect }]
  }
  switch (kind) {
    case 'consumeEffects':
      return [
        { name: t('施加药水效果'), icon: 'vial', detail: 'apply-effect' },
        { name: t('播放声音'), icon: 'sound', detail: 'play-sound' },
        { name: t('随机传送'), icon: 'teleport', detail: 'random-teleport' },
        { name: t('清除全部效果'), icon: 'clear', detail: 'clear-effect' },
      ].map(r => ({ ...r, value: { type: r.detail, ...consumeEffects[r.detail] } }))
    case 'actions':
    case 'customClick':
      return catalog.actions.map(type => ({
        name: actionNames[type],
        icon: type,
        value: newRule('action', type),
        detail: type,
      }))
    case 'conditions':
      return catalog.conditions.map(type => ({
        name: conditionNames[type],
        icon: type,
        value: newRule('condition', type),
        detail: type,
      }))
    case 'conditionGroups':
      return [{ name: t('添加条件组'), icon: 'branch', value: {}, base: 'vip' }]
    case 'products':
      return [
        { name: t('普通商品'), icon: 'gem', value: newProduct('DIAMOND'), base: 'diamond' },
        {
          name: t('商品子按钮'),
          icon: 'stack',
          base: 'bundle',
          value: {
            'as-sub-button': '',
            'display-item': { material: 'CHEST' },
            'default-buy-amount': 64,
          },
        },
      ]
    case 'buttons':
      return [
        { name: t('普通按钮'), icon: 'cursor', value: newButton('STONE_BUTTON'), base: 'button' },
        {
          name: t('打开菜单'),
          icon: 'menu',
          value: { ...newButton('BOOK'), actions: { 1: newRule('action', 'open_menu') } },
          base: 'menu',
        },
        {
          name: t('打开商店'),
          icon: 'shop',
          value: { ...newButton('CHEST'), actions: { 1: newRule('action', 'shop_menu') } },
          base: 'shop',
        },
        {
          name: t('返回上级'),
          icon: 'back',
          value: {
            'display-item': { material: 'ARROW', name: t('返回上级') },
            actions: { 1: newRule('action', 'back') },
          },
          base: 'back',
        },
        {
          name: t('关闭菜单'),
          icon: 'close',
          value: {
            'display-item': { material: 'BARRIER', name: t('关闭') },
            actions: { 1: { type: 'close' } },
          },
          base: 'close',
        },
      ]
    case 'things':
    case 'prices': {
      const economy = [
        { name: t('插件货币'), icon: 'coin', value: money(100), detail: 'Vault · PlayerPoints …' },
        { name: t('经验点数'), icon: 'vial', value: money(10, 'exp'), detail: 'exp' },
        { name: t('经验等级'), icon: 'meter', value: money(1, 'levels'), detail: 'levels' },
      ]
      const item = { name: t('物品'), icon: 'gem', value: { material: 'DIAMOND', amount: 1 } }
      return [
        ...(kind === 'prices' ? [...economy, item] : [item, ...economy]),
        {
          name: t('第三方物品'),
          icon: 'blade',
          value: { 'hook-plugin': 'ItemsAdder', 'hook-item': '', amount: 1 },
        },
        {
          name: t('占位符与动作'),
          icon: 'file',
          value: { 'match-placeholder': '%player_health%', amount: 1, 'take-actions': {} },
        },
        {
          name: t('动态金额'),
          icon: 'clock',
          value: {
            ...money('55 + ({buy-times-server} - {sell-times-server}) * 0.1'),
            'min-amount': 1,
            'max-amount': 500,
          },
        },
        ...(kind === 'prices'
          ? [{ name: t('引用共享价格'), icon: 'coins', value: { 'shared-price': 'vault' } }]
          : []),
      ]
    }
    case 'clickActions':
      return [
        {
          name: t('点击事件'),
          icon: 'cursor',
          value: { 'display-name': t('点击动作'), 1: newRule('action', 'message') },
          base: 'custom',
        },
      ]
    case 'previous':
    case 'next':
      return [
        {
          name: t('翻页按钮'),
          icon: 'back',
          value: {
            ...newButton('ARROW'),
            [kind === 'previous' ? 'hide-on-first-page' : 'hide-on-last-page']: true,
          },
          base: kind === 'previous' ? 'l' : 'r',
        },
      ]
    case 'amountButtons':
      return [
        {
          name: t('增加或减少'),
          icon: 'stack',
          value: { ...newButton('SLIME_BALL'), 'add-amount': 1 },
        },
        { name: t('指定数量'), icon: 'shop', value: { ...newButton('CHEST'), 'set-amount': 64 } },
      ]
    case 'confirmButtons':
      return [
        {
          name: t('确认交易'),
          icon: 'check',
          value: { ...newButton('EMERALD'), 'click-action': 'buy' },
        },
      ]
    case 'editButtons':
      return [
        {
          name: t('编辑收藏'),
          icon: 'tag',
          value: {
            'normal-display-item': { material: 'NAME_TAG' },
            'editing-display-item': { material: 'PAPER' },
          },
        },
      ]
    case 'searchButtons':
      return [
        {
          name: t('搜索动作'),
          icon: 'match',
          value: { ...newButton('SPYGLASS'), 'action-type': 'input-name' },
        },
      ]
    case 'stateButtons':
      return [
        {
          name: t('状态按钮'),
          icon: 'file',
          value: { 'empty-input': newButton('PAPER'), 'has-input': newButton('BOOK') },
        },
      ]
    case 'areas':
      return ['grid', 'stack', 'free'].map((type, i) => ({
        name: [t('网格区域'), t('堆叠区域'), t('自由区域')][i],
        icon: ['grid', 'stack', 'layout'][i],
        base: 'area',
        value: { type, x: 0, y: 0, width: 400, height: 200 },
      }))
    case 'headers':
      return [
        {
          name: t('页眉文字'),
          icon: 'sign',
          base: 'header',
          value: { enabled: true, text: '{title}', x: 8, y: 8, width: 160 },
        },
      ]
    case 'nbtValues':
      return [
        { name: t('添加 NBT 标签'), icon: 'tag', value: ctx.path.at(-1) === 'string' ? '' : 0 },
      ]
    case 'pluginEnchants':
      return [{ name: t('添加插件附魔'), icon: 'book', value: 1 }]
    case 'enchants':
      return [{ name: t('选择附魔'), icon: 'book', base: 'sharpness', value: 1 }]
    case 'attributes':
      return [
        {
          name: t('属性修饰符'),
          icon: 'blade',
          value: {
            type: ctx.path.includes('component') ? 'minecraft:attack_damage' : 'ATTACK_DAMAGE',
            name: 'ultimateshop:bonus',
            amount: 1,
            operation: 'ADD_NUMBER',
            slot: ctx.path.includes('component') ? 'mainhand' : 'HAND',
          },
        },
      ]
    case 'contents':
      return [
        { name: t('容器物品'), icon: 'bag', value: { material: 'STONE', amount: 1 }, base: '0' },
      ]
    case 'variants':
      return [{ name: t('条件外观'), icon: 'image', value: { material: 'EMERALD' }, base: 'vip' }]
    case 'limits':
    case 'values':
      return [{ name: t('添加条件值'), icon: 'clock', value: 1, base: 'vip' }]
    case 'elements':
      return [{ name: t('加权元素'), icon: 'die', value: { rate: 1 }, base: 'option' }]
    case 'modifierRules':
      return [
        {
          name: t('匹配规则'),
          icon: 'key',
          base: 'rule',
          value: { operation: 'MULTIPLY', value: 1, 'match-item': { 'has-name': true } },
        },
      ]
    case 'layout':
      return [{ name: t('空白行'), icon: 'shop', value: '000000000' }]
  }
  if (Array.isArray(ctx.data)) {
    const parent = ctx.path.at(-1)
    const prefix = ctx.path.includes('component') ? 'minecraft:' : ''
    if (parent === 'effects') {
      const id = prefix ? 'minecraft:speed' : 'SPEED'
      const chance = ctx.path.at(-2) === 'food' ? ', 1' : ''
      return [
        { name: t('药水效果'), icon: 'vial', value: id + ', 200, 0, false, true, true' + chance },
      ]
    }
    if (parent === 'suspicious-stew-effects') {
      return [{ name: t('迷之炖菜效果'), icon: 'vial', value: 'minecraft:speed, 200' }]
    }
    if (parent === 'patterns' || parent === 'banner-patterns') {
      return [
        {
          name: t('旗帜图案'),
          icon: 'sign',
          value: prefix ? 'minecraft:border: RED' : 'BORDER: RED',
        },
      ]
    }
    if (parent === 'rules' && ctx.path.at(-2) === 'tool') {
      return [{ name: t('挖掘规则'), icon: 'blade', value: prefix + 'stone, 1, true' }]
    }
    if (parent === 'flag') return [{ name: t('开关'), icon: 'check', value: false }]
    if (parent === 'float') return [{ name: t('数值'), icon: 'file', value: 0 }]
    const sample = ctx.data[0]
    const integer =
      ['apply', 'black-slots'].includes(String(ctx.path.at(-1))) ||
      ['number', 'bigint'].includes(typeof sample)
    return [
      {
        name: t('新增列表项'),
        icon: 'file',
        value: isSection(sample) ? {} : integer ? 0 : typeof sample === 'boolean' ? false : '',
      },
    ]
  }
  return []
}

export function asVariants(doc: Document, path: NodePath) {
  const original = doc.getIn(path, true)
  if (!original) {
    throw new Error(t('请先添加展示物品。'))
  }
  put(doc, path, {})
  doc.setIn([...path, 'default'], original)
}

export function ensureSection(doc: Document, root: Section, path: NodePath, value: Section = {}) {
  const current = valueAt(root, path)
  if (current == null || (Array.isArray(current) && !current.length)) {
    replaceValue(doc, path, value)
  } else if (!isSection(current)) {
    throw new Error(t('已有数据类型与目标类型不符，请先转换字段类型。'))
  }
}

export function ruleDescription(value: unknown, condition = false) {
  const obj = section(value)
  const type = str(obj.type)
  const title = (condition ? conditionNames : actionNames)[type] || type
  const part = [
    'message',
    'main-title',
    'command',
    'permission',
    'world',
    'biome',
    'entity',
    'sound',
    'shop',
    'menu',
    'menu-type',
    'particle',
    'description',
    'potion',
    'rate',
    'time',
    'server',
    'placeholder',
  ].find(k => obj[k] != null)
  const detail =
    type === 'placeholder'
      ? [obj.placeholder, obj.rule, obj.value].map(s => str(s)).join(' ')
      : part
        ? str(obj[part])
        : ''
  const nested = [
    Object.keys(child(obj, 'actions')).length,
    Object.keys(child(obj, 'conditions')).length,
  ]
  return { title, detail, nested, icon: type }
}

export function newKeyFor(ctx: FormSection, recipe: Recipe) {
  if (ctx.kind === 'contents') {
    let i = 0
    while (Object.hasOwn(section(ctx.data), i)) {
      i++
    }
    return String(i)
  }
  return nextKey(ctx.data, recipe.base)
}
