import data from '../../.cache/catalog.json' with { type: 'json' }
import { computed } from 'vue'
import { child, merge, parse, type Section } from './yaml.ts'
import { languageId, localizedLabels, t } from './i18n.ts'
import type { ConfigFile } from './files.ts'

export interface Scope {
  id: string
  title: string
  icon: string
  dir: string
  template: string
  hint: string
  fixed?: string
}

export const scopes: Scope[] = [
  {
    id: 'config',
    get title() {
      return t('全局配置')
    },
    icon: 'COMMAND_BLOCK',
    dir: '',
    fixed: 'config',
    template: 'config',
    get hint() {
      return t('服务器、交易、菜单、数据同步')
    },
  },
  {
    id: 'shop',
    get title() {
      return t('商店')
    },
    icon: 'CHEST',
    dir: 'shops/',
    template: 'example',
    get hint() {
      return t('商品、价格、限购与点击事件')
    },
  },
  {
    id: 'menu',
    get title() {
      return t('普通菜单')
    },
    icon: 'BOOK',
    dir: 'menus/common_menus/',
    template: 'main',
    get hint() {
      return t('大厅、分类和多级跳转')
    },
  },
  {
    id: 'template',
    get title() {
      return t('商店菜单模板')
    },
    icon: 'BOOKSHELF',
    dir: 'menus/shop_menu_templates/',
    template: 'example-shop-menu',
    get hint() {
      return t('复用布局、分页和按钮')
    },
  },
  {
    id: 'more',
    get title() {
      return t('数量选择菜单')
    },
    icon: 'SLIME_BALL',
    dir: 'menus/buy_more_menus/',
    template: 'buy-more',
    get hint() {
      return t('加减数量、确认交易')
    },
  },
  {
    id: 'search',
    get title() {
      return t('搜索菜单')
    },
    icon: 'SPYGLASS',
    dir: 'menus/search_menus/',
    template: 'search',
    get hint() {
      return t('输入、搜索结果和状态')
    },
  },
  {
    id: 'favourite',
    get title() {
      return t('收藏菜单')
    },
    icon: 'NAME_TAG',
    dir: 'menus/favourite_menus/',
    template: 'favourite',
    get hint() {
      return t('收藏列表、排序和移除')
    },
  },
  {
    id: 'itemSell',
    get title() {
      return t('物品出售菜单')
    },
    icon: 'HOPPER',
    dir: 'menus/item_sell_menus/',
    template: 'item-sell',
    get hint() {
      return t('投入物品、确认和数量上限')
    },
  },
  {
    id: 'ui',
    get title() {
      return t('界面样式')
    },
    icon: 'PAINTING',
    dir: 'ui/',
    template: 'classic',
    get hint() {
      return t('画布、区域、主题和渲染器')
    },
  },
  {
    id: 'item',
    get title() {
      return t('保存的物品')
    },
    icon: 'DIAMOND_SWORD',
    dir: 'items/',
    template: 'ItemFormatTestSword',
    get hint() {
      return t('物品属性、Paper 组件和材质')
    },
  },
  {
    id: 'price',
    get title() {
      return t('共享价格')
    },
    icon: 'GOLD_INGOT',
    dir: 'shared_prices/',
    template: 'vault',
    get hint() {
      return t('复用货币、物品与条件规则')
    },
  },
  {
    id: 'shared',
    get title() {
      return t('共享交易次数')
    },
    icon: 'CLOCK',
    dir: 'shared_use_times/',
    template: 'example',
    get hint() {
      return t('跨商品限额和重置时间')
    },
  },
  {
    id: 'random',
    get title() {
      return t('随机占位符')
    },
    icon: 'ENDER_PEARL',
    dir: 'placeholders/random_placeholders/',
    template: 'daily',
    get hint() {
      return t('随机池、权重和重置')
    },
  },
  {
    id: 'conditional',
    get title() {
      return t('条件占位符')
    },
    icon: 'COMPARATOR',
    dir: 'placeholders/conditional_placeholders/',
    template: 'example',
    get hint() {
      return t('按条件选择或计算值')
    },
  },
  {
    id: 'custom',
    get title() {
      return t('自定义占位符')
    },
    icon: 'PAPER',
    dir: 'placeholders/custom_placeholders/',
    template: 'example',
    get hint() {
      return t('默认值、个人变量和周期')
    },
  },
  {
    id: 'stick',
    get title() {
      return t('出售棒')
    },
    icon: 'STICK',
    dir: 'sell_sticks/',
    template: 'A',
    get hint() {
      return t('物品外观、次数、倍率与动作')
    },
  },
  {
    id: 'chest',
    get title() {
      return t('出售箱')
    },
    icon: 'TRAPPED_CHEST',
    dir: 'sell_chests/',
    template: 'A',
    get hint() {
      return t('自动出售、全息文本与偏移')
    },
  },
  {
    id: 'language',
    get title() {
      return t('语言与消息')
    },
    icon: 'WRITABLE_BOOK',
    dir: 'languages/',
    get template() {
      return pluginLanguage.value
    },
    get hint() {
      return t('翻译、消息、命令和菜单文本')
    },
  },
  {
    id: 'glyph',
    get title() {
      return t('字形宽度')
    },
    icon: 'FEATHER',
    dir: '',
    fixed: 'glyph-widths',
    template: 'glyph-widths',
    get hint() {
      return t('自定义字符的显示宽度')
    },
  },
]

const other: Scope = {
  id: 'other',
  get title() {
    return t('其他配置')
  },
  icon: 'MAP',
  dir: '',
  template: '',
  get hint() {
    return t('自定义字段、列表与配置节')
  },
}

export function scopeOf(path: string) {
  return scopes.find(s => (s.fixed ? path === s.fixed + '.yml' : path.startsWith(s.dir))) ?? other
}

export function scopePath(scope: Scope, id = scope.template) {
  return scope.dir + (scope.fixed || id) + '.yml'
}
// Relative to plugins/UltimateShop/. Singletons live in the plugin root.
export function scopeLocation(scope: Scope) {
  return scope.fixed ? scopePath(scope) : scope.dir || './'
}

const raw = data as unknown as {
  itemDefaults: Record<
    string,
    { attributes?: Section[]; durability?: number; rarity?: string; scale?: number }
  >
  enchantments: { id: string; curse: boolean; max: number }[]
  trimColors: Record<string, string>
  stock: Record<string, string>
  presets: Record<string, Record<string, string>>
  item: Section
  components: Record<string, Section>
  componentHelp: Record<string, string>
  economies: string[]
  economyHooks: Record<string, boolean>
  resetModes: string[]
  failTypes: string[]
  menuTypes: string[]
  actions: string[]
  conditions: string[]
  registry: Record<string, Record<string, Record<string, string>>>
  materialNames: Record<string, Record<string, string>>
  bridge: string[]
}

export const catalog = {
  ...raw,
  get vanilla() {
    return raw.registry[languageId.value] ?? raw.registry.en_US
  },
}
const pluginLanguage = computed(() =>
  Object.hasOwn(raw.stock, 'languages/' + languageId.value + '.yml') ? languageId.value : 'en_US',
)
export const presetLabels = computed(() => {
  const defaults = child(stockRoot('languages/en_US.yml'), 'editor')
  if (pluginLanguage.value === 'en_US') return defaults
  return merge(defaults, child(stockRoot('languages/' + pluginLanguage.value + '.yml'), 'editor'))
})

const parsed = new Map<string, Section>()

export function stockRoot(path: string) {
  if (!Object.hasOwn(catalog.stock, path)) {
    throw new Error(t('未找到内置配置：{0}', path))
  }
  if (!parsed.has(path)) {
    parsed.set(path, parse(catalog.stock[path]).root)
  }
  return parsed.get(path)!
}

export function stockList(scope: Scope) {
  return Object.keys(catalog.stock).filter(path => scopeOf(path).id === scope.id)
}

export function stockWorkspace(): ConfigFile[] {
  const main = 'menus/common_menus/main.yml'
  return [main, ...Object.keys(catalog.stock).filter(path => path !== main)].map(path => ({
    path,
    source: catalog.stock[path],
  }))
}

export const actionNames: Record<string, string> = localizedLabels({
  message: '发送消息',
  title: '标题与副标题',
  action_bar: '动作栏消息',
  particle: '粒子效果',
  sound: '播放声音',
  announcement: '全服公告',
  effect: '药水效果',
  console_command: '控制台命令',
  op_command: '以 OP 执行命令',
  player_command: '玩家命令',
  close: '关闭菜单',
  back: '返回上一级',
  teleport: '传送',
  entity_spawn: '生成实体',
  mythicmobs_spawn: '生成 MythicMobs 生物',
  open_menu: '打开菜单',
  shop_menu: '打开商店',
  sell_all_menu: '打开全部出售',
  buy_more_menu: '打开数量选择',
  buy: '购买',
  sell: '出售',
  chance: '按概率执行',
  delay: '延迟执行',
  any: '随机执行',
  conditional: '满足条件后执行',
  connect: '连接子服',
  update_title: '刷新标题',
  update_gui: '刷新界面',
  prompt: '请求输入',
  toggle_favourite: '切换收藏',
  add_favourite: '加入收藏',
  remove_favourite: '移出收藏',
  add_custom_placeholder: '增加自定义变量',
})
export const conditionNames: Record<string, string> = localizedLabels({
  biome: '生物群系',
  menu: '菜单 ID',
  menu_type: '菜单类型',
  permission: '权限',
  placeholder: '占位符比较',
  world: '所在世界',
  any: '满足任一条件',
  not: '条件取反',
})
export const { economies, economyHooks } = catalog
export const clickTypes = [
  'LEFT',
  'SHIFT_LEFT',
  'RIGHT',
  'SHIFT_RIGHT',
  'WINDOW_BORDER_LEFT',
  'WINDOW_BORDER_RIGHT',
  'MIDDLE',
  'NUMBER_KEY',
  'DOUBLE_CLICK',
  'DROP',
  'CONTROL_DROP',
  'CREATIVE',
  'SWAP_OFFHAND',
  'UNKNOWN',
]
export const stockTemplates: Record<string, Section> = Object.fromEntries(
  Object.keys(catalog.stock)
    .filter(path => path.startsWith('menus/shop_menu_templates/'))
    .map(path => [path.slice(path.lastIndexOf('/') + 1, -4), stockRoot(path)]),
)
