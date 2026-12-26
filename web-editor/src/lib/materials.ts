import vanilla from '../../.cache/vanilla.json' with { type: 'json' }

import { catalog } from './catalog.ts'
import { languageId, t } from './i18n.ts'

export const minecraftVersion = vanilla.version
export const categories = [
  '方块',
  '装备',
  '工具',
  '矿物',
  '食物',
  '红石',
  '装饰',
  '生物',
  '道具',
] as const
type Category = (typeof categories)[number] | '自定义'

export interface Material {
  id: string
  name: string
  category: Category
  icon: string
}

function category(id: string, block: boolean): Category {
  if (id.endsWith('_SPAWN_EGG')) return '生物'
  if (
    /(SWORD|HELMET|CHESTPLATE|LEGGINGS|BOOTS|ARMOR|SPEAR|BOW|SHIELD|ELYTRA|MACE|TRIDENT|ARROW)$/.test(
      id,
    )
  ) {
    return '装备'
  }
  if (
    /(PICKAXE|_AXE|_HOE|SHOVEL|BUCKET|FISHING_ROD|SHEARS|FLINT_AND_STEEL|BRUSH|CLOCK|COMPASS|SPYGLASS)$/.test(
      id,
    )
  ) {
    return '工具'
  }
  if (
    /^(DIAMOND|EMERALD|COAL|CHARCOAL|LAPIS_LAZULI|REDSTONE|QUARTZ|AMETHYST_SHARD|NETHERITE_SCRAP)$|(_ORE|_INGOT|_NUGGET)$|^RAW_(COPPER|GOLD|IRON)$/.test(
      id,
    )
  ) {
    return '矿物'
  }
  if (
    /APPLE|BEEF|STEW|CARROT|POTATO|COOKED_|COOKIE|HONEY_BOTTLE|MELON_SLICE|PUMPKIN_PIE|BERRIES|CHORUS_FRUIT|CHICKEN|RABBIT$|MUTTON|(^|_)(WHEAT|BREAD|SALMON|COD|CAKE|PORKCHOP)$/.test(
      id,
    )
  ) {
    return '食物'
  }
  if (
    /REDSTONE|PISTON|RAIL|HOPPER|REPEATER|COMPARATOR|LEVER|OBSERVER|DISPENSER|DROPPER|TRIPWIRE|BUTTON|PRESSURE_PLATE|TARGET|^TNT$/.test(
      id,
    )
  ) {
    return '红石'
  }
  if (
    /FLOWER|SAPLING|TULIP|DANDELION|BANNER|CANDLE|HEAD$|SIGN$|TORCH|BED$|POTTED_|LANTERN|GLASS_PANE|CARPET|PAINTING|ITEM_FRAME|_POT$/.test(
      id,
    )
  ) {
    return '装饰'
  }
  return block ? '方块' : '道具'
}

const entries = new Map<string, Material>()
for (const [id, , icon, block] of vanilla.items as [string, string, string, boolean][]) {
  entries.set(id, {
    id,
    icon,
    category: category(id, block),
    get name() {
      return materialName(id, languageId.value)
    },
  })
}
const heads: Record<string, string> = vanilla.heads

export function isVanilla(id: string) {
  return entries.has(id.toUpperCase())
}

export function materialName(id: string, language: string) {
  const key = id.replace(/^minecraft:/i, '').toUpperCase()
  if (!entries.has(key)) return id
  return catalog.materialNames[language]?.[key] ?? catalog.materialNames.en_US[key]
}

export function material(id: string, skull = ''): Material {
  const key = id.replace(/^minecraft:/i, '').toUpperCase()
  const item = entries.get(key)
  if (item && key === 'PLAYER_HEAD' && Object.hasOwn(heads, skull)) {
    return { ...item, icon: heads[skull] }
  }
  return (
    item ?? {
      id,
      name: id || t('自定义物品'),
      category: '自定义',
      icon: entries.get('STRUCTURE_VOID')!.icon,
    }
  )
}

export const quickPicks = [
  'GRASS_BLOCK',
  'OAK_LOG',
  'BRICKS',
  'TNT',
  'WATER_BUCKET',
  'TORCH',
  'WHEAT',
  'RED_MUSHROOM',
  'POPPY',
  'DIAMOND_SWORD',
  'GOLDEN_PICKAXE',
  'IRON_AXE',
  'BOW',
  'ARROW',
  'SHIELD',
  'DIAMOND_HELMET',
  'DIAMOND_CHESTPLATE',
  'DIAMOND_BOOTS',
  'EMERALD_BLOCK',
  'QUARTZ',
  'GLOWSTONE_DUST',
  'LAVA_BUCKET',
  'GOLDEN_CARROT',
  'SALMON',
  'ENCHANTED_BOOK',
  'NETHER_STAR',
  'NAME_TAG',
].map(id => material(id))
const popular = new Set(quickPicks.map(item => item.id))
export const materials = [
  ...quickPicks,
  ...[...entries.values()].filter(item => !popular.has(item.id)),
]
