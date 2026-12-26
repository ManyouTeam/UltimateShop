import { t } from './i18n.ts'
import { catalog } from './catalog.ts'
import { newProduct } from './edits.ts'
import { layoutRows } from './inventory.ts'
import { createYaml, type Section } from './yaml.ts'
import { fileId, isShop, type ConfigFile } from './files.ts'

type Sample = [material: string, buy: number, sell: number, amount?: number]

const gems: Sample[] = [
  ['DIAMOND', 100, 50],
  ['EMERALD', 80, 40],
  ['GOLD_INGOT', 36, 18],
  ['IRON_INGOT', 18, 9],
  ['LAPIS_LAZULI', 12, 6, 8],
  ['REDSTONE', 8, 4, 16],
  ['AMETHYST_SHARD', 24, 12, 4],
]
const equipment: Sample[] = [
  ['DIAMOND_SWORD', 260, 110],
  ['DIAMOND_PICKAXE', 320, 145],
  ['IRON_AXE', 55, 25],
  ['BOW', 35, 12],
  ['ARROW', 16, 6, 32],
  ['SHIELD', 45, 15],
  ['DIAMOND_CHESTPLATE', 840, 390],
]
const food: Sample[] = [
  ['APPLE', 8, 4, 4],
  ['GOLDEN_APPLE', 310, 140],
  ['BREAD', 16, 4, 8],
  ['COOKED_BEEF', 24, 10, 8],
  ['CARROT', 8, 3, 16],
  ['MELON_SLICE', 5, 2, 8],
  ['CAKE', 24, 10],
]
const magic: Sample[] = [
  ['ENDER_PEARL', 50, 20, 4],
  ['BLAZE_ROD', 35, 10],
  ['ENCHANTED_BOOK', 220, 80],
  ['EXPERIENCE_BOTTLE', 48, 24, 8],
  ['POTION', 60, 25],
  ['NETHER_STAR', 3600, 1800],
  ['TOTEM_OF_UNDYING', 900, 400],
]
const blocks: Sample[] = [
  ['GRASS_BLOCK', 16, 8, 64],
  ['DIRT', 8, 2, 64],
  ['STONE', 16, 4, 64],
  ['COBBLESTONE', 8, 3, 64],
  ['SAND', 16, 6, 64],
  ['BRICKS', 32, 16, 64],
  ['OBSIDIAN', 50, 18, 8],
  ['OAK_LOG', 48, 22, 32],
  ['OAK_PLANKS', 24, 10, 64],
  ['CHERRY_LOG', 72, 32, 32],
  ['GLASS', 24, 12, 32],
  ['GLOWSTONE', 60, 30, 8],
  ['TNT', 45, 15, 4],
  ['BOOKSHELF', 80, 35, 4],
  ['WHITE_WOOL', 24, 10, 16],
  ['ORANGE_WOOL', 32, 15, 16],
  ['YELLOW_WOOL', 32, 15, 16],
  ['PINK_WOOL', 32, 15, 16],
  ['BLUE_WOOL', 32, 15, 16],
  ['LIME_WOOL', 32, 15, 16],
  ['BLACK_WOOL', 32, 15, 16],
]

export function pagedShop(id: string, name: string, rows: number): ConfigFile {
  const source = createYaml({
    settings: {
      'shop-name': name,
      'buy-more': true,
      'hide-message': false,
      'menu-settings': {
        title: '{shop-name}',
        size: rows * 9,
        layout: [...Array(rows - 1).fill('PPPPPPPPP'), 'l000x000r'],
        'shop-items': ['P'],
        'previous-page-item': {
          l: {
            'hide-on-first-page': true,
            'display-item': { material: 'ARROW', name: t('&e上一页') },
          },
        },
        'next-page-item': {
          r: {
            'hide-on-last-page': true,
            'display-item': { material: 'ARROW', name: t('&e下一页') },
          },
        },
      },
    },
    items: {},
    buttons: {
      x: {
        'display-item': { material: 'BARRIER', name: t('&c关闭商店') },
        actions: { 1: { type: 'close' } },
      },
    },
  })
  return { path: 'shops/' + id + '.yml', source }
}

export function shopFile(
  id: string,
  name: string,
  rows: number,
  samples: Sample[] = [],
  icon = 'CHEST',
  parent = 'main',
): ConfigFile {
  const layout = Array<string>(rows * 9).fill('0')
  const items: Section = {}
  samples.forEach(([type, buy, sell, amount], index) => {
    const key = type.toLowerCase()
    const item = newProduct(type, buy, sell, amount)
    if (type === 'DIAMOND') {
      Object.assign(item['display-item'], { lore: [t('用于合成工具和盔甲')] })
    }
    items[key] = item
    layout[10 + Math.floor(index / 7) * 9 + (index % 7)] = key
  })
  const buttons: Section = {}
  if (samples.length) {
    const start = (rows - 1) * 9
    layout[start + 1] = 'back'
    layout[start + 4] = 'help'
    layout[start + 7] = 'close'
    buttons.back = {
      'display-item': { material: 'ARROW', name: t('&e返回上级') },
      actions: { 1: { type: 'back', menu: parent } },
    }
    buttons.help = {
      'display-item': { material: 'BOOK', name: t('&b交易说明'), lore: [t('&7点击查看交易方式')] },
      actions: {
        1: { type: 'message', message: t('左键购买，右键出售，Shift + 右键选择交易份数。') },
      },
    }
    buttons.close = {
      'display-item': { material: 'BARRIER', name: t('&c关闭商店') },
      actions: { 1: { type: 'close' } },
    }
  }
  const source = createYaml({
    settings: {
      'shop-name': name,
      'buy-more': true,
      'hide-message': false,
      'menu-settings': { title: '{shop-name}', size: rows * 9, layout: layoutRows(layout) },
    },
    items,
    ...(samples.length ? { buttons } : {}),
  })
  return { path: 'shops/' + id + '.yml', source, icon }
}

export function menuFile(
  id: string,
  title: string,
  rows: number,
  shops: { path: string; icon: string; name: string }[],
  parent?: string,
): ConfigFile {
  if (shops.length > rows * 9) {
    throw new Error(t('菜单空间不足，请增加行数。'))
  }
  const layout = Array<string>(rows * 9).fill('0')
  const buttons: Section = {}
  const width = rows * 7 >= shops.length ? 7 : 9
  const start = Math.floor((rows - Math.ceil(shops.length / width)) / 2)
  shops.forEach((shop, index) => {
    const key = (isShop(shop.path) ? 'shop_' : 'menu_') + (index + 1)
    const row = Math.floor(index / width)
    const count = Math.min(shops.length - row * width, width)
    const column = Math.floor((9 - count) / 2) + (index % width)
    layout[9 * (start + row) + column] = key
    buttons[key] = {
      'display-item': { material: shop.icon, name: shop.name },
      actions: {
        1: isShop(shop.path)
          ? { type: 'shop_menu', shop: fileId(shop.path) }
          : { type: 'open_menu', menu: fileId(shop.path) },
      },
    }
  })
  if (parent) {
    layout[layout.length - 5] = 'back'
    buttons.back = {
      'display-item': { material: 'ARROW', name: t('&e返回上级') },
      actions: { 1: { type: 'back', menu: parent } },
    }
  }
  const source = createYaml({ title, size: rows * 9, layout: layoutRows(layout), buttons })
  return { path: 'menus/common_menus/' + id + '.yml', source }
}

export function examples() {
  const shops = [
    shopFile(
      'general',
      t('综合商店'),
      6,
      [...gems, ...equipment, ...food, ...magic],
      'CHEST',
      'market',
    ),
    shopFile('building', t('建筑方块'), 5, blocks, 'GRASS_BLOCK', 'market'),
    shopFile(
      'equipment',
      t('武器装备'),
      5,
      [
        ...equipment,
        ['IRON_SWORD', 42, 16],
        ['GOLDEN_AXE', 110, 48],
        ['IRON_PICKAXE', 56, 25],
        ['DIAMOND_SHOVEL', 110, 50],
        ['IRON_HELMET', 94, 40],
        ['IRON_CHESTPLATE', 146, 65],
        ['IRON_BOOTS', 75, 32],
      ],
      'DIAMOND_SWORD',
      'adventure',
    ),
    shopFile(
      'food',
      t('食物农产'),
      5,
      [
        ...food,
        ['WHEAT', 8, 4, 16],
        ['POTATO', 12, 6, 16],
        ['SALMON', 10, 4, 4],
        ['PUMPKIN', 8, 4, 8],
        ['GOLDEN_CARROT', 48, 24, 4],
        ['HONEY_BOTTLE', 20, 8],
        ['MILK_BUCKET', 32, 12],
      ],
      'APPLE',
      'market',
    ),
    shopFile(
      'ores',
      t('矿物资源'),
      5,
      [
        ...gems,
        ['COAL', 20, 8, 16],
        ['COPPER_INGOT', 12, 6],
        ['QUARTZ', 14, 7, 4],
        ['DIAMOND_BLOCK', 900, 450],
        ['EMERALD_BLOCK', 720, 360],
        ['GOLD_BLOCK', 324, 162],
        ['IRON_BLOCK', 162, 81],
      ],
      'EMERALD',
      'adventure',
    ),
    shopFile('magic', t('魔法道具'), 4, magic, 'POTION', 'adventure'),
  ]
  const link = (index: number, name: string) => ({
    path: shops[index].path,
    name,
    icon: shops[index].icon!,
  })
  const market = menuFile(
    'market',
    t('日用集市'),
    4,
    [link(0, t('综合商店')), link(1, t('建筑方块')), link(3, t('食物农产'))],
    'main',
  )
  const adventure = menuFile(
    'adventure',
    t('冒险补给'),
    4,
    [link(2, t('武器装备')), link(4, t('矿物资源')), link(5, t('魔法道具'))],
    'main',
  )
  const main = menuFile('main', t('商店大厅'), 3, [
    { path: market.path, name: t('&e日用集市'), icon: 'HAY_BLOCK' },
    { path: adventure.path, name: t('&b冒险补给'), icon: 'COMPASS' },
  ])
  main.icon = 'BELL'
  const config = { path: 'config.yml', source: catalog.stock['config.yml'] }
  return [main, market, adventure, ...shops, config].map(file => ({ ...file, example: true }))
}
