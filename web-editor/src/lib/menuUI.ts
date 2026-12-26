import { catalog, stockRoot } from './catalog.ts'
import { companion, type ConfigFile } from './files.ts'
import { t } from './i18n.ts'
import { inLanguage, visibleIn, type Entry, type Inventory, type Slot } from './inventory.ts'
import { child, isSection, merge, str, type Section } from './yaml.ts'

export function graphicalStyle(menu: Section, config: Section, files: ConfigFile[]) {
  const global = child(config, 'menu')
  const force = child(global, 'force-ui')
  const forcedStyle = force.enabled ? str(force.style).trim() : ''
  const globalUI = child(global, 'ui')
  const local = child(menu, 'ui')

  function load(id: string) {
    const path = 'ui/' + id + '.yml'
    return (
      companion(files, path) ?? (Object.hasOwn(catalog.stock, path) ? stockRoot(path) : undefined)
    )
  }

  const preset = str(globalUI.style, 'classic')
  const style = forcedStyle || str(local.style, preset)
  let defaults = merge(load(preset) ?? stockRoot('ui/classic.yml'), globalUI)
  if (style !== preset || forcedStyle) {
    defaults = merge(defaults, load(style) ?? {})
  }
  return forcedStyle ? merge(local, defaults) : merge(defaults, local)
}

// ObjectMenu.getUiMenu adds placed buttons and unlisted products after the
// inventory layout. This includes products on subsequent inventory pages.
export function graphicalSlots(board: Inventory, language: string) {
  const slots = board.slots(0, true, 'dialog')
  const present = new Set(slots.map(slot => slot.entry))
  const buttons = [...board.buttons.keys()].sort().map(id => board.buttons.get(id)!)
  for (const entry of [...buttons, ...board.products.values()]) {
    if (present.has(entry) || !visibleIn(entry, 'dialog', board.menu, board.general, 'ore')) {
      continue
    }
    if (
      (entry.kind !== 'product' || board.menu['dynamic-layout']) &&
      !child(entry.config, 'ui').placement
    ) {
      continue
    }
    slots.push({ entry, index: slots.length, token: entry.id, dynamic: false })
  }
  for (const slot of slots) {
    if (slot.entry) {
      slot.entry = inLanguage(slot.entry, language)
    }
  }
  return slots
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

interface Widget {
  box: Box
  page: number
  slot: Slot
  entry: Entry
  card: boolean
}

interface Decoration {
  key: string
  config: Section
  box: Box
}

function box(config: Section, width = 0, height = 0): Box {
  return {
    x: Number(config.x ?? 0),
    y: Number(config.y ?? 0),
    width: Number(config.width ?? width),
    height: Number(config.height ?? height),
  }
}

function validate(b: Box, parent: Box, subject: string) {
  if (
    !Object.values(b).every(Number.isSafeInteger) ||
    b.x < parent.x ||
    b.y < parent.y ||
    b.width < 24 ||
    b.height < 9 ||
    b.y % 9 ||
    b.height % 9 ||
    b.x + b.width > parent.x + parent.width ||
    b.y + b.height > parent.y + parent.height
  ) {
    throw new Error(
      t(
        '「{0}」的位置或尺寸无效。元素须位于所属区域内，宽度至少为 24，纵坐标和高度须为 9 的倍数。',
        subject,
      ),
    )
  }
}

function intersects(a: Box, b: Box) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

function areaFor(key: string, data: Section, canvas: Box) {
  const bounds = box(data)
  validate(bounds, canvas, key)
  const type = str(data.type, 'free')
  const direction = str(data.direction, 'vertical')
  const columns = Number(data.columns ?? 1)
  const rows = Number(data.rows ?? 1)
  const gx = Number(data['gap-x'] ?? data.gap ?? 0)
  const gy = Number(data['gap-y'] ?? data.gap ?? 0)
  const horizontal = type === 'stack' && direction === 'horizontal'
  const width = horizontal
    ? Number(data['item-width'] ?? 108)
    : Math.floor((bounds.width - (columns - 1) * gx) / columns)
  const height =
    type === 'stack'
      ? Number(data['item-height'] ?? 36)
      : Number(data['cell-height'] ?? Math.floor((bounds.height - (rows - 1) * gy) / rows / 9) * 9)
  const invalidGrid = type === 'grid' && rows * height + (rows - 1) * gy > bounds.height
  if (
    !['grid', 'stack', 'free'].includes(type) ||
    (type === 'stack' && !['vertical', 'horizontal'].includes(direction)) ||
    ![columns, rows, gx, gy, width, height].every(Number.isSafeInteger) ||
    columns < 1 ||
    columns > 36 ||
    rows < 1 ||
    rows > 60 ||
    gx < 0 ||
    gy < 0 ||
    gy % 9 ||
    (type !== 'free' && (width < 24 || height < 27 || height % 9 || invalidGrid))
  ) {
    throw new Error(t('区域「{0}」的行列数、间距或单元格尺寸无效。', key))
  }
  return {
    key,
    data,
    bounds,
    type,
    horizontal,
    columns,
    rows,
    gx,
    gy,
    width,
    height,
    cells: new Set<number>(),
    cursor: 0,
  }
}

// Match MenuUILayout.arrange: reserve explicit cells first; assign the
// remainder by placement order, then slot. A grid can span several pages.
export function arrangeUI(slots: Slot[], ui: Section) {
  const layout = child(ui, 'layout')
  const canvas = box(child(layout, 'canvas'), 648, 396)
  if (
    canvas.width < 144 ||
    canvas.width > 900 ||
    canvas.height < 144 ||
    canvas.height > 540 ||
    !Number.isSafeInteger(canvas.width) ||
    !Number.isSafeInteger(canvas.height) ||
    canvas.height % 9
  ) {
    throw new Error(t('画布宽度须为 144–900，高度须为 144–540 且为 9 的倍数。'))
  }
  const areas = new Map(
    Object.keys(child(layout, 'areas')).map(id => [
      id,
      areaFor(id, child(layout.areas, id), canvas),
    ]),
  )
  const defaults = child(ui.products, 'placement')
  const ordered = slots
    .flatMap(slot => {
      const entry = slot.entry
      if (!entry) return []
      const local = child(entry.config, 'ui')
      if (entry.kind !== 'product' && !isSection(local.placement)) return []
      const placement = {
        ...(entry.kind === 'product' ? defaults : {}),
        ...child(local, 'placement'),
      }
      if (placement.enabled === false) return []
      const area = areas.get(str(placement.area))
      if (!area) {
        throw new Error(t('「{0}」引用的布局区域不存在：{1}。', entry.id, str(placement.area)))
      }
      const order = Number(placement.order ?? (slot.index < 54 ? slot.index : 10000 + slot.index))
      const card = str(local.appearance, entry.kind === 'product' ? 'card' : 'button') === 'card'
      let reserved: number | undefined
      if (area.type === 'grid' && placement.row != null) {
        const row = Number(placement.row)
        const column = Number(placement.column ?? 0)
        reserved = row * area.columns + column
        if (
          !Number.isSafeInteger(reserved) ||
          row < 0 ||
          column < 0 ||
          column >= area.columns ||
          area.cells.has(reserved)
        ) {
          throw new Error(t('「{0}」指定的网格位置无效或已被占用。', entry.id))
        }
        area.cells.add(reserved)
      }
      return [{ entry, slot, area, placement, order, reserved, card }]
    })
    .sort((a, b) => a.order - b.order || a.slot.index - b.slot.index)

  const widgets: Widget[] = []
  let pages = 1
  for (const { entry, slot, area, placement, reserved, card } of ordered) {
    const { bounds, type, columns, rows, gx, gy, width, height } = area
    const b = box(placement, type === 'free' ? 108 : width, type === 'free' ? 27 : height)
    let page = -1
    if (type === 'grid') {
      while (area.cells.has(area.cursor)) {
        area.cursor++
      }
      const index = reserved ?? area.cursor++
      const cell = index % (columns * rows)
      page = Math.floor(index / (columns * rows))
      pages = Math.max(pages, page + 1)
      b.x = (cell % columns) * (width + gx)
      b.y = Math.floor(cell / columns) * (height + gy)
    } else if (type === 'stack') {
      const index = area.cursor++
      b.x = area.horizontal ? index * (width + gx) : 0
      b.y = area.horizontal ? 0 : index * (height + gy)
      if (!area.horizontal && !placement.width) {
        b.width = bounds.width
      }
    } else if (placement.x == null || placement.y == null) {
      throw new Error(t('自由布局中的「{0}」须同时配置 x 和 y。', entry.id))
    }
    b.x += bounds.x
    b.y += bounds.y
    validate(b, bounds, entry.id)
    if (card && b.height < 99) {
      throw new Error(t('卡片「{0}」的高度不能小于 99。', entry.id))
    }
    const overlap = widgets.find(
      widget => (page < 0 || widget.page < 0 || widget.page === page) && intersects(widget.box, b),
    )
    if (overlap) {
      throw new Error(t('「{0}」与「{1}」在画布中重叠。', entry.id, overlap.entry.id))
    }
    widgets.push({ entry, slot, card, box: b, page })
  }

  function decorations(name: 'header' | 'pagination') {
    const items: Decoration[] = []
    const section = child(layout, name)
    if (name === 'pagination' && (pages < 2 || section.enabled === false)) return items
    for (const [key, config] of Object.entries(section)) {
      if (!isSection(config) || config.enabled === false) {
        continue
      }
      const b = box(config, name === 'header' ? 108 : 36, 27)
      validate(b, canvas, key)
      const overlap = widgets.find(widget => intersects(widget.box, b))
      if (overlap) {
        throw new Error(t('「{0}」与「{1}」在画布中重叠。', key, overlap.entry.id))
      }
      items.push({ key, config, box: b })
    }
    return items
  }

  return {
    canvas,
    areas,
    pages,
    widgets,
    header: decorations('header'),
    pagination: decorations('pagination'),
  }
}
