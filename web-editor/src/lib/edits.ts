import { t } from './i18n.ts'
import { isMap, type Document } from 'yaml'
import type { Entry, Inventory, Slot } from './inventory.ts'
import { layoutRows } from './inventory.ts'
import { isVanilla, material } from './materials.ts'
import {
  child,
  isSection,
  moveKey,
  numberOrExpression,
  put,
  renameKey,
  str,
  type Section,
} from './yaml.ts'
import { changeSource, disablePrices, localPrices, money, price, type Direction } from './prices.ts'

function defaultName(id: string) {
  // A saved item or an unknown material supplies its own name on the server.
  return isVanilla(id) ? material(id).name : undefined
}

export function newProduct(id: string, buy = 100, sell = 50, amount = 1) {
  return {
    'display-item': { material: id, name: defaultName(id), amount },
    'price-mode': 'CLASSIC_ALL',
    'product-mode': 'CLASSIC_ALL',
    products: { 1: { material: id, amount } },
    'buy-prices': { 1: money(buy) },
    'sell-prices': { 1: money(sell) },
  }
}

export function newButton(id: string) {
  return { 'display-item': { material: id, name: defaultName(id) } }
}

export function setPrice(
  doc: Document,
  entry: Entry,
  dir: Direction,
  input: string,
  general: Section,
  source?: { type: string; reference: string },
) {
  const p = price(entry, dir, general)
  const amount = input.trim()
  if (!amount && !source) {
    if (p.multiple) {
      throw new Error(t('此价格包含多条规则或沿用默认设置，请在完整商品配置中修改。'))
    }
    return disablePrices(doc, entry, dir, general)
  }
  const type = source?.type ?? p.type
  const reference = (source?.reference ?? p.reference).trim()
  if (p.enabled && amount === p.amount && type === p.type && reference === p.reference) return
  if ((!amount && type !== 'shared-price') || Number(amount) < 0) {
    throw new Error(t('请填写非负价格或表达式。'))
  }
  if ((type === 'material' || type === 'shared-price') && !reference) {
    throw new Error(t('请填写价格引用的 ID。'))
  }
  const rule = [...localPrices(doc, entry, p), p.key]
  if (!p.enabled) {
    put(doc, rule, type === 'shared-price' ? {} : { 'start-apply': 0 })
  }
  if (!p.enabled || type !== p.type || reference !== p.reference) {
    changeSource(doc, rule, p.enabled ? p.rule : {}, type, reference)
  }
  put(doc, [...rule, 'amount'], amount ? numberOrExpression(amount, p.rule.amount) : undefined)
}

export function setDisplay(doc: Document, entry: Entry, key: string, value: unknown) {
  if (!isMap(doc.getIn([...entry.path, 'display-item'], true)) && !entry.inherited) {
    const display = { ...entry.product }
    for (const field of [
      'give-actions',
      'take-actions',
      'apply-conditions',
      'require-conditions',
      'start-apply',
      'end-apply',
    ]) {
      delete display[field]
    }
    if (!display.material && !display['hook-item'] && key !== 'material') {
      throw new Error(t('请先为该商品设置展示材质。'))
    }
    put(doc, [...entry.path, 'display-item'], display)
  }
  const path = [...entry.path, 'display-item']
  if (key === 'name' && entry.namePath) {
    put(doc, [...path, ...entry.namePath], value)
    return
  }
  if (key === 'lore' && doc.hasIn([...path, 'component', key])) {
    path.push('component')
  }
  put(doc, [...path, key], value)
}

export function setAmount(doc: Document, entry: Entry, value: string) {
  if (entry.kind === 'product' && entry.productKey) {
    put(
      doc,
      [...entry.path, 'products', entry.productKey, 'amount'],
      numberOrExpression(value, entry.product.amount),
    )
    // A custom display can represent a different stack. Only keep a matching
    // product and display in sync; do not overwrite an independent quantity.
    if (
      !entry.display.material ||
      entry.display.material !== entry.product.material ||
      (entry.display.amount != null && str(entry.display.amount) !== entry.amount)
    ) {
      return
    }
  }
  put(
    doc,
    [...entry.path, 'display-item', 'amount'],
    numberOrExpression(value, entry.display.amount),
  )
}

export function replaceMaterial(doc: Document, entry: Entry, id: string, displayOnly: boolean) {
  const visual = isSection(entry.config['display-item']) ? entry.display : entry.product
  const name = str(visual.name)
  if (!displayOnly && entry.productKey) {
    put(doc, [...entry.path, 'products', entry.productKey, 'material'], id)
  }
  if (displayOnly || isSection(entry.config['display-item']) || !entry.productKey) {
    setDisplay(doc, entry, 'material', id)
  }
  if (name === entry.item.name) {
    if (!displayOnly && !isSection(entry.config['display-item']) && entry.productKey) {
      put(doc, [...entry.path, 'products', entry.productKey, 'name'], defaultName(id))
    } else {
      setDisplay(doc, entry, 'name', defaultName(id))
    }
  }
}

export function writeLayout(doc: Document, inv: Inventory, layout: string[]) {
  if (inv.fallback) {
    throw new Error(t('请先导入对应的菜单模板，或在功能配置中添加布局。'))
  }
  put(doc, [...inv.menuPath, 'layout'], layoutRows(layout))
  if (layout.length !== inv.layout.length) {
    put(doc, [...inv.menuPath, 'size'], layout.length)
  }
}

function emptyToken(inv: Inventory) {
  return (
    ['0', '-', '_', ' '].find(
      id =>
        !inv.products.has(id) &&
        !inv.buttons.has(id) &&
        !inv.markers.includes(id) &&
        !inv.placeholders.has(id),
    ) ?? emptyId(inv, 'empty')
  )
}

function emptyId(inv: Inventory, start: string) {
  const layoutIds = inv.layout.flatMap(token => token.split('||').map(id => id.trim()))
  const used = new Set([
    ...inv.order,
    ...inv.buttons.keys(),
    ...layoutIds,
    ...inv.markers,
    ...inv.placeholders.keys(),
  ])
  let id = start
  let n = 2
  while (used.has(id)) {
    id = start + '_' + n++
  }
  return id
}

export function resize(doc: Document, inv: Inventory, size: number) {
  if (size === inv.layout.length) return
  if (inv.hasPages && inv.sequential && !inv.fallback) {
    // Repeat product rows, not the footer. A paging row may have a decorative
    // pane at either end, but must never duplicate actions or fixed products.
    const slots = inv.slots(0)
    const rows = Array.from({ length: slots.length / 9 }, (_, i) => slots.slice(i * 9, i * 9 + 9))
    const repeatable = (row: Slot[]) =>
      row.some(s => s.auto !== undefined) &&
      row.every(
        s =>
          !s.dynamic &&
          !s.placeholder &&
          (s.auto !== undefined ||
            !s.entry ||
            (s.entry.kind === 'button' && s.entry.name === ' ' && !s.entry.config.actions)),
      )
    const pivot = rows.findLastIndex(repeatable)
    const difference = size / 9 - rows.length
    if (pivot < 0 || rows.filter(repeatable).length + difference < 1) {
      throw new Error(t('需保留商品行和导航行。请在「功能配置」中调整自定义布局。'))
    }
    if (difference > 0) {
      rows.splice(pivot, 0, ...Array(difference).fill(rows[pivot]))
    } else {
      while (rows.length > size / 9) {
        rows.splice(rows.findLastIndex(repeatable), 1)
      }
    }
    writeLayout(
      doc,
      inv,
      rows.flat().map(s => s.token),
    )
    return
  }
  if (size > inv.layout.length) {
    writeLayout(doc, inv, [...inv.layout, ...Array(size - inv.layout.length).fill(emptyToken(inv))])
    return
  }
  const rows = inv.slots(0)
  const used = (s: Slot) => s.entry || s.dynamic || s.placeholder || s.auto !== undefined
  for (let i = rows.length - 9; i >= 0 && rows.length > size; i -= 9) {
    if (!rows.slice(i, i + 9).some(used)) {
      rows.splice(i, 9)
    }
  }
  // Preserve order and all references. Never drop a product or navigation button.
  while (rows.length > size) {
    const i = rows.findLastIndex(s => !used(s))
    if (i < 0) {
      throw new Error(t('已用槽位超过 {0}，请先移除部分商品或按钮。', size))
    }
    rows.splice(i, 1)
  }
  writeLayout(
    doc,
    inv,
    rows.map(s => s.token),
  )
}

export function placeExisting(doc: Document, inv: Inventory, id: string, slot: Slot) {
  if (
    slot.entry ||
    slot.auto !== undefined ||
    slot.dynamic ||
    slot.placeholder ||
    inv.markers.length
  ) {
    throw new Error(t('请选择固定布局中的空槽位。'))
  }
  const layout = [...inv.layout]
  layout[slot.index] = id
  writeLayout(doc, inv, layout)
}

export function addEntry(
  doc: Document,
  inv: Inventory,
  slot: Slot | undefined,
  data: Section,
  button: boolean,
) {
  if (slot?.entry || slot?.placeholder || slot?.dynamic) {
    throw new Error(t('请选择空槽位。'))
  }
  const auto = !button && inv.shop && inv.markers.length > 0
  if (!slot && !(auto && inv.hasPages)) {
    throw new Error(t('槽位已满，请增加行数或清空槽位。'))
  }
  if (button && (slot?.auto !== undefined || inv.fallback)) {
    throw new Error(t('请在商品标记以外的空槽位添加按钮。'))
  }
  if (auto && slot && slot.auto === undefined) {
    throw new Error(t('此菜单按顺序填入商品，请选择带有商品标记的槽位。'))
  }
  if (auto && !inv.sequential && slot?.auto !== inv.order.length) {
    throw new Error(t('此菜单按标记顺序填入商品，请选择下一个商品槽位。'))
  }
  const base =
    str(child(data, 'display-item').material) || str(child(child(data, 'products'), '1').material)
  const stem = base.toLowerCase().replace(/[^a-z0-9_]/g, '_') || 'item'
  const id = emptyId(inv, button ? 'btn_' + stem : stem)
  put(doc, [button ? 'buttons' : 'items', id], data)
  if (!auto && slot) {
    const layout = [...inv.layout]
    layout[slot.index] = id
    writeLayout(doc, inv, layout)
  }
  return id
}

export function moveSlot(doc: Document, inv: Inventory, from: Slot, to: Slot) {
  if (!from.entry || from.index === to.index) return
  if (from.dynamic || to.dynamic || from.placeholder || to.placeholder) {
    throw new Error(t('请在「功能配置」中调整动态槽位和特殊标记。'))
  }
  if (from.auto !== undefined && to.auto !== undefined) {
    const items = doc.get('items', true)
    if (!isMap(items)) {
      throw new Error(t('商店缺少 items 配置节。'))
    }
    const a = from.auto
    const b = to.auto
    if (b >= items.items.length) {
      moveKey(items, a, items.items.length - 1)
    } else {
      ;[items.items[a], items.items[b]] = [items.items[b], items.items[a]]
    }
  } else {
    if (from.auto !== undefined || to.auto !== undefined) {
      throw new Error(t('自动商品槽位仅能与其他自动商品槽位交换。'))
    }
    const layout = [...inv.layout]
    layout[from.index] = to.token
    layout[to.index] = from.token
    writeLayout(doc, inv, layout)
  }
}

export function removeEntry(doc: Document, inv: Inventory, entry: Entry, slot?: Slot) {
  if (entry.inherited || !['product', 'button'].includes(entry.kind) || slot?.dynamic) {
    throw new Error(t('模板槽位和动态槽位需在相应的 YAML 文件中修改。'))
  }
  if (!inv.fallback && slot && slot.auto === undefined) {
    const layout = [...inv.layout]
    layout[slot.index] = emptyToken(inv)
    writeLayout(doc, inv, layout)
    if (layout.some(token => token.split('||').some(id => id.trim() === entry.id))) return
  }
  put(doc, entry.path, undefined)
}

export function renameEntry(doc: Document, inv: Inventory, entry: Entry, value: string) {
  if (entry.id === value) return
  if (!/^[\p{L}\p{N}_-]+$/u.test(value)) {
    throw new Error(t('ID 仅支持文字、数字、下划线或短横线。'))
  }
  if (emptyId(inv, value) !== value) {
    throw new Error(t('该 ID 已被占用。'))
  }
  if (entry.inherited || !['product', 'button'].includes(entry.kind)) {
    throw new Error(t('请在模板中修改此 ID。'))
  }
  renameKey(doc, entry.path, value)
  if (!inv.fallback && !inv.markers.includes(entry.id)) {
    const layout = inv.layout.map(token =>
      token
        .split('||')
        .map(id => (id.trim() === entry.id ? value : id))
        .join('||'),
    )
    if (layout.some((id, i) => id !== inv.layout[i])) {
      writeLayout(doc, inv, layout)
    }
  }
  for (const item of inv.products.values()) {
    if (item.config['as-sub-button'] === entry.id) {
      put(doc, [...item.path, 'as-sub-button'], value)
    }
  }
}
