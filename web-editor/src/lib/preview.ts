import { shallowReactive, type InjectionKey } from 'vue'
import {
  inLanguage,
  visibleIn,
  type Entry,
  type Inventory,
  type Presentation,
  type Slot,
} from './inventory.ts'
import { materialName } from './materials.ts'
import { localize, plain } from './text.ts'
import { str, type Section } from './yaml.ts'

interface Result {
  shop: Inventory
  entry: Entry
}

// This state belongs to one open preview, not to a player's data or a file.
export function createSession() {
  const state = shallowReactive({
    keywords: '',
    editing: false,
    favorites: [] as Result[],
  })

  function add(shop: Inventory, entry: Entry) {
    const exists = state.favorites.some(
      f => f.shop.shopId === shop.shopId && f.entry.id === entry.id,
    )
    if (!exists) {
      state.favorites = [...state.favorites, { shop, entry }]
    }
    return !exists
  }

  function change(index: number, action: string) {
    const updated = [...state.favorites]
    if (!updated[index]) return
    const [item] = updated.splice(index, 1)
    if (action === 'forward' || action === 'backward') {
      updated.splice(Math.max(0, index + (action === 'forward' ? -1 : 1)), 0, item)
    } else if (action !== 'remove') {
      return
    }
    state.favorites = updated
  }

  return { state, add, change }
}

export const sessionKey: InjectionKey<ReturnType<typeof createSession>> = Symbol('menu preview')

export function searchProducts(
  shops: Inventory[],
  keywords: string,
  view: Presentation,
  dictionary: Section,
  onlyListed: boolean,
  language = 'en_US',
) {
  const normalize = (text: string) =>
    plain(text, dictionary)
      .toLowerCase()
      .replace(/[\s_-]/g, '')
  const pattern = normalize(keywords)
  const results: Result[] = []
  if (!pattern) return results
  for (const shop of shops) {
    const listed = onlyListed && shop.settings['secret-shop-items'] !== false
    for (const entry of shop.products.values()) {
      if (
        listed &&
        (shop.unplaced.includes(entry.id) ||
          !visibleIn(entry, view, shop.menu, shop.general, shop.dialogLayout))
      ) {
        continue
      }
      const type = entry.item.id
      const aliases = [
        str(entry.config['display-name']),
        entry.name,
        type,
        materialName(type, language),
        materialName(type, 'en_US'),
        materialName(type, 'zh_CN'),
      ]
      if (aliases.some(name => normalize(name).includes(pattern))) {
        results.push({ shop, entry })
      }
    }
  }
  return results
}

export function previewSlots(
  board: Inventory,
  page: number,
  view: Presentation,
  language: string,
  results: Result[],
  editing: boolean,
) {
  const slots = board.slots(page, true, view, editing)
  const menuType = board.menu['menu-type']
  const marker = str(board.menu['result-item'], menuType === 'search' ? '6' : '1')
  let cursor = 0
  for (const slot of slots) {
    if (
      (menuType === 'search' || menuType === 'favourite') &&
      slot.token === marker &&
      results[cursor]
    ) {
      slot.origin = results[cursor].shop
      slot.entry = results[cursor].entry
      slot.resultIndex = cursor++
    }
    if (slot.entry) {
      slot.entry = inLanguage(slot.entry, language)
    }
  }
  return slots
}

export function resultLore(slot: Slot, menu: Section, dictionary?: Section, editing = false) {
  const lines = menu[editing ? 'editing-result-lore' : 'result-lore']
  const { entry, origin } = slot
  if (!origin || !entry || !Array.isArray(lines)) return []
  const shop = localize(str(origin.settings['shop-name'], origin.shopId), dictionary)
  return lines.map(line =>
    localize(str(line), dictionary)
      .replaceAll('{shop}', () => shop)
      .replaceAll('{product}', () => entry.id),
  )
}
