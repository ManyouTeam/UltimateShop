import { t } from './i18n.ts'
import type { Document } from 'yaml'
import { child, isSection, keys, merge, str, type Parsed, type Path, type Section } from './yaml.ts'
import { isVanilla, material, materialName, type Material } from './materials.ts'
import { plain } from './text.ts'

export type Presentation = 'inventory' | 'dialog' | 'form'

export interface Entry {
  id: string
  path: Path
  kind: 'product' | 'button' | 'previous' | 'next' | 'special'
  config: Section
  display: Section
  product: Section
  productKey: string
  fieldOrder: Record<string, string[]>
  item: Material
  name: string
  namePath?: Path
  implicitName: boolean
  amount: string
  inherited: boolean
}

export interface Slot {
  index: number
  token: string
  entry?: Entry
  auto?: number
  dynamic: boolean
  placeholder?: string
  // Search results and favorites retain the source shop's prices and controls.
  origin?: Inventory
  resultIndex?: number
}

export function tokens(row: string) {
  const result: string[] = []
  for (let i = 0; i < row.length; i++) {
    if (row[i] === '`') {
      const end = row.indexOf('`', i + 1)
      if (end < 0) {
        throw new Error(t('布局中有未闭合的反引号。'))
      }
      result.push(row.slice(i + 1, end))
      i = end
    } else {
      result.push(row[i])
    }
  }
  return result
}

export function layoutRows(layout: string[]) {
  const rows: string[] = []
  for (let start = 0; start < layout.length; start += 9) {
    rows.push(
      layout
        .slice(start, start + 9)
        .map(id => (id.length === 1 ? id : '`' + id + '`'))
        .join(''),
    )
  }
  return rows
}

function readLayout(menu: Section) {
  if (!Array.isArray(menu.layout)) {
    throw new Error(t('layout 必须是每行 9 格的列表。'))
  }
  const size = Number(menu.size ?? 54)
  if (![9, 18, 27, 36, 45, 54].includes(size)) {
    throw new Error(t('size 应为 9、18、27、36、45 或 54。'))
  }
  const layout = menu.layout.flatMap((row, i) => {
    const ids = tokens(str(row))
    if (ids.length !== 9) {
      throw new Error(t('布局第 {0} 行有 {1} 格，应为 9 格。纯数字行请加引号。', i + 1, ids.length))
    }
    return ids
  })
  if (layout.length !== size) {
    throw new Error(t('layout 共 {0} 格，与 size: {1} 不符。', layout.length, size))
  }
  return layout
}

function readEntry(
  doc: Document,
  saved: Map<string, Material>,
  path: Path,
  config: Section,
  kind: Entry['kind'],
  inherited = false,
): Entry {
  const id = path.at(-1)!
  const products = child(config, 'products')
  const productKey = keys(doc, [...path, 'products'])[0] ?? Object.keys(products)[0] ?? ''
  const product = child(products, productKey)
  // JS enumerates numeric IDs in ascending order; YAML order determines
  // which matching price is tried first in ANY mode.
  const fieldOrder: Record<string, string[]> = {}
  for (const key of ['buy-prices', 'sell-prices', 'prices', 'actions', 'products']) {
    const owner =
      kind === 'product' && key !== 'products' && !isSection(config[key])
        ? ['general-configs']
        : path
    fieldOrder[key] = keys(doc, [...owner, key])
  }
  const rawDisplay = child(config, 'display-item')
  const display = isSection(rawDisplay.default) ? rawDisplay.default : rawDisplay
  const visual = isSection(config['display-item']) ? display : product
  const type =
    str(visual['hook-item']) ||
    str(visual.material) ||
    str(product.material) ||
    str(config['as-sub-button'])
  const component = child(visual, 'component')
  const item = saved.get(type) ?? material(type, str(component.skull ?? visual.skull))
  let namePath: Path | undefined
  let label = ''
  for (const key of ['item-name', 'name']) {
    if (component[key] != null || visual[key] != null) {
      namePath = component[key] != null ? ['component', key] : [key]
      label = str(component[key] ?? visual[key])
      break
    }
  }
  const name = label || (type ? item.name : str(config['display-name']) || id)
  const implicitName = !label && !saved.has(type) && isVanilla(item.id)
  return {
    id,
    path,
    kind,
    config,
    display,
    product,
    productKey,
    fieldOrder,
    item,
    name,
    namePath,
    implicitName,
    inherited,
    amount: str(product.amount ?? display.amount, '1'),
  }
}

export function inLanguage(entry: Entry, language: string): Entry {
  if (!entry.implicitName) return entry
  return { ...entry, name: materialName(entry.item.id, language) }
}

function dialogLayoutFor(menu: Section, config: Section) {
  const defaults = child(config, 'menu')
  const force = child(defaults, 'force-ui')
  const forced = force.enabled ? str(force.type).toLowerCase() : ''
  const layout = str(
    child(menu, 'dialog').layout ?? child(defaults, 'dialog').layout,
    'multi-action',
  ).toLowerCase()
  const type = ['ore', 'item-action-list'].includes(forced) ? forced : layout
  if (
    type === 'ore' &&
    (forced === 'dialog' || ['search', 'favourite'].includes(str(menu['menu-type'])))
  ) {
    return 'multi-action'
  }
  return type
}

export function inventory(
  parsed: Parsed,
  shop: boolean,
  template?: Section,
  saved = new Map<string, Material>(),
  shopId = '',
  config: Section = {},
) {
  const { doc, root } = parsed
  if (shop && !isSection(root.items)) {
    throw new Error(t('商店需包含 items 配置节。空商店可使用 items: {}。'))
  }
  const settings = child(root, 'settings')
  const menuPath = shop ? ['settings', 'menu-settings'] : []
  const localMenu = shop ? child(settings, 'menu-settings') : root
  const menu = template ? merge(template, localMenu) : localMenu
  const templateId = str(settings.menu)
  const dialogLayout = dialogLayoutFor(menu, config)
  const fallback = shop && menu.layout === undefined
  const layout = fallback ? Array<string>(54).fill('P') : readLayout(menu)
  const markers = fallback
    ? ['P']
    : Array.isArray(menu['shop-items'])
      ? [...new Set(menu['shop-items'].map(id => str(id).trim()).filter(Boolean))]
      : []
  const order = shop ? keys(doc, ['items']) : []
  const products = new Map<string, Entry>()
  const buttons = new Map<string, Entry>()
  const general = child(root, 'general-configs')
  for (const id of order) {
    const config = child(root, 'items')[id]
    if (!isSection(config)) {
      throw new Error(t('items.{0} 应为键值对。', id))
    }
    products.set(id, readEntry(doc, saved, ['items', id], config, 'product'))
  }
  const placeholders = new Map<string, string>()
  for (const [key, label] of [
    ['input-item', t('投入物品')],
    ['result-item', t('结果槽位')],
    ['display-item', t('展示物品')],
  ]) {
    const id = str(menu[key])
    if (id) {
      placeholders.set(id, label)
    }
  }
  for (const [key, label] of [
    ['input-items', t('投入物品')],
    ['result-items', t('结果槽位')],
    ['display-items', t('展示物品')],
    ['search-items', t('搜索结果')],
    ['favourite-items', t('收藏商品')],
  ]) {
    if (Array.isArray(menu[key])) {
      for (const id of menu[key]) {
        placeholders.set(str(id), label)
      }
    }
  }

  function collect(parent: Section, path: Path, group: string, kind: Entry['kind']) {
    for (const [id, config] of Object.entries(child(parent, group))) {
      if (!isSection(config)) {
        continue
      }
      const fromTemplate =
        path.length > 0 &&
        Object.hasOwn(child(template, group), id) &&
        !Object.hasOwn(child(localMenu, group), id)
      buttons.set(id, readEntry(doc, saved, [...path, group, id], config, kind, fromTemplate))
    }
  }

  collect(menu, menuPath, 'buttons', 'button')
  // Shop buttons precede products, which in turn precede template buttons.
  for (const id of order) {
    buttons.delete(id)
  }
  if (shop) {
    collect(root, [], 'buttons', 'button')
  }
  collect(menu, menuPath, 'amount-items', 'special')
  collect(menu, menuPath, 'confirm-items', 'special')
  collect(menu, menuPath, 'action-items', 'special')
  for (const [id, config] of Object.entries(child(menu, 'state-items'))) {
    buttons.set(
      id,
      readEntry(
        doc,
        saved,
        [...menuPath, 'state-items', id],
        child(config, 'empty-input'),
        'special',
      ),
    )
  }
  if (isSection(menu['confirm-button']) && str(menu['confirm-item'])) {
    buttons.set(
      str(menu['confirm-item']),
      readEntry(doc, saved, [...menuPath, 'confirm-button'], menu['confirm-button'], 'special'),
    )
  }
  const editButtons = new Map<string, Entry>()
  for (const [id, config] of Object.entries(child(menu, 'edit-mode-item'))) {
    const path = [...menuPath, 'edit-mode-item', id]
    buttons.set(
      id,
      readEntry(
        doc,
        saved,
        path,
        { 'display-item': child(config, 'normal-display-item') },
        'special',
      ),
    )
    editButtons.set(
      id,
      readEntry(
        doc,
        saved,
        path,
        { 'display-item': child(config, 'editing-display-item') },
        'special',
      ),
    )
  }
  const emptyFavorite =
    menu['menu-type'] === 'favourite' && isSection(menu['empty-item'])
      ? readEntry(doc, saved, [...menuPath, 'empty-item'], menu['empty-item'], 'special')
      : undefined
  collect(menu, menuPath, 'previous-page-item', 'previous')
  collect(menu, menuPath, 'next-page-item', 'next')
  const hasPages =
    fallback || layout.some(id => ['previous', 'next'].includes(buttons.get(id)?.kind ?? ''))
  const sequential = markers.length === 1
  const capacity = sequential ? layout.filter(id => id === markers[0]).length : markers.length
  if (shop && !fallback && hasPages && (!sequential || !capacity)) {
    throw new Error(t('翻页菜单需配置 shop-items 标记，并在 layout 中使用该标记。'))
  }
  const pages = hasPages && capacity ? Math.max(1, Math.ceil(order.length / capacity)) : 1
  const warnings: string[] = []
  if (fallback) {
    warnings.push(
      templateId
        ? t('未找到模板 {0}，暂按商品顺序显示。', templateId)
        : t('未配置菜单，暂按商品顺序显示。'),
    )
  }
  if (menu['dynamic-layout']) {
    warnings.push(t('动态布局按候选顺序预览，实际内容由服务器决定。'))
  }
  const listed = new Set<string>()

  function slots(page: number, preview = false, view?: Presentation, editing = false): Slot[] {
    let cursor = 0
    return layout.map((token, index) => {
      const candidates = token.split('||').map(part => part.trim())
      const dynamic = candidates.length > 1 || token.includes('{')
      const slot: Slot = { index, token, dynamic }
      const seq = sequential && candidates.includes(markers[0]) ? cursor++ : -1
      for (const id of candidates) {
        const marker = markers.indexOf(id)
        if (marker >= 0) {
          if (!shop) {
            slot.placeholder = t('商品槽位 {0}', id)
            break
          }
          slot.auto = sequential ? seq + page * capacity : marker
          slot.entry = products.get(order[slot.auto])
        } else {
          slot.entry = (editing && editButtons.get(id)) || buttons.get(id) || products.get(id)
          if (
            preview &&
            view !== 'dialog' &&
            emptyFavorite &&
            id === str(menu['result-item'], '1')
          ) {
            slot.entry = emptyFavorite
          }
          if (placeholders.has(id)) {
            slot.placeholder = placeholders.get(id)
          }
        }
        if (slot.entry && view && !visibleIn(slot.entry, view, menu, general, dialogLayout)) {
          slot.entry = undefined
          continue
        }
        if (slot.entry || slot.placeholder) {
          break
        }
      }
      const entry = slot.entry
      if (entry && preview) {
        const atStart =
          entry.kind === 'previous' && page === 0 && entry.config['hide-on-first-page'] !== false
        const atEnd =
          entry.kind === 'next' && page === pages - 1 && entry.config['hide-on-last-page'] !== false
        if (atStart || atEnd) {
          const hidden = entry.config['hidden-item']
          slot.entry = isSection(hidden)
            ? readEntry(doc, saved, entry.path, { 'display-item': hidden }, 'special', true)
            : undefined
        }
      }
      return slot
    })
  }

  if (hasPages && capacity) {
    for (const id of order) {
      listed.add(id)
    }
  } else {
    for (const slot of slots(0)) {
      if (slot.entry?.kind === 'product') {
        listed.add(slot.entry.id)
      }
    }
  }
  const unplaced = order.filter(id => !listed.has(id))
  if (unplaced.length) {
    warnings.push(t('{0} 件商品未在布局中显示。', unplaced.length))
  }
  return {
    shop,
    shopId,
    settings,
    menu,
    menuPath,
    templateId,
    dialogLayout,
    fallback,
    general,
    layout,
    markers,
    order,
    products,
    buttons,
    placeholders,
    capacity,
    sequential,
    pages,
    hasPages,
    warnings,
    unplaced,
    slots,
  }
}

// Ore and the item action list inherit Dialog visibility unless overridden.
export function visibleIn(
  entry: Entry,
  view: Presentation,
  menu: Section,
  general: Section,
  mode = str(child(menu, 'dialog').layout),
) {
  const visibility = child(entry.config, 'menu-visibility')
  const fallback = entry.kind === 'product' ? child(general, 'menu-visibility') : {}
  const layout = mode === 'ore' ? mode : str(child(entry.config, 'dialog').layout, mode)
  const key = view === 'dialog' && ['item-action-list', 'ore'].includes(layout) ? layout : view
  const enabled = visibility[key] ?? fallback[key] ?? visibility[view] ?? fallback[view]
  if (enabled === false) return false
  const item = isSection(entry.config['display-item']) ? entry.display : entry.product
  if (view === 'form' && child(item, 'bedrock').hide === true) return false
  return view === 'inventory' || !!plain(entry.name)
}

export type Inventory = ReturnType<typeof inventory>

export function entryName(entry: Entry) {
  return plain(entry.name) || entry.item.name
}

export function availableSlot(inv: Inventory, page: number, from = -1) {
  const slots = inv.slots(page)
  const empty = [...slots.slice(from + 1), ...slots.slice(0, from + 1)].filter(
    slot => !slot.entry && !slot.placeholder && !slot.dynamic,
  )
  if (inv.markers.length && inv.shop) {
    const auto = empty.find(slot => slot.auto === inv.order.length)
    if (auto || inv.hasPages) return auto
  }
  return empty.find(slot => slot.auto === undefined)
}

export function findEntry(inv: Inventory, id: string) {
  if (inv.sequential && inv.capacity && inv.hasPages) {
    const page = Math.max(0, Math.floor(inv.order.indexOf(id) / inv.capacity))
    const slot = inv.slots(page).find(s => s.entry?.id === id)
    if (slot) return { page, index: slot.index }
  }
  const slot = inv.slots(0).find(s => s.entry?.id === id)
  return slot ? { page: 0, index: slot.index } : undefined
}
