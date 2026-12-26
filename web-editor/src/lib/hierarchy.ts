import { t } from './i18n.ts'
import { scopeOf, stockTemplates } from './catalog.ts'
import { addEntry, removeEntry, writeLayout } from './edits.ts'
import { companion, fileId, isShop, rootOf, templateFor, type ConfigFile } from './files.ts'
import { inventory, type Slot } from './inventory.ts'
import { child, isSection, parse, put, serialize, str, type Section } from './yaml.ts'

export interface Link {
  parent: string
  target: string
  button: string
  icon: string
  label: string
  direct: boolean
}

export const isBranch = (path: string) => scopeOf(path).id === 'menu'
export const isNode = (path: string) =>
  ['menu', 'shop', 'search', 'favourite', 'itemSell'].includes(scopeOf(path).id)

function* jumps(
  actions: Section,
  depth = 0,
): Generator<{ type: string; id: string; direct: boolean }> {
  const list = Object.values(actions)
  for (const action of list) {
    if (!isSection(action)) {
      continue
    }
    const type = str(action.type)
    if (type === 'open_menu' || type === 'shop_menu') {
      yield {
        type,
        id: str(type === 'shop_menu' ? action.shop : action.menu),
        direct: depth === 0 && list.length === 1,
      }
    }
    if (isSection(action.actions)) {
      yield* jumps(action.actions, depth + 1)
    }
  }
}

export function hierarchy(files: ConfigFile[]) {
  const nodes = files.filter(f => isNode(f.path))
  const menus = nodes.filter(f => isBranch(f.path))
  const edges: Link[] = []
  const config = companion(files, 'config.yml')
  const mainId = str(child(child(config, 'menu'), 'auto-open').menu, 'main')
  const main = menus.find(f => fileId(f.path) === mainId)
  for (const menu of menus) {
    for (const [button, data] of Object.entries(child(rootOf(menu), 'buttons'))) {
      const display = child(data, 'display-item')
      for (const jump of jumps(child(data, 'actions'))) {
        const target = nodes.find(
          f => fileId(f.path) === jump.id && isShop(f.path) === (jump.type === 'shop_menu'),
        )
        if (!target) {
          continue
        }
        edges.push({
          parent: menu.path,
          target: target.path,
          button,
          icon: str(display.material),
          label: str(display.name),
          direct: jump.direct,
        })
      }
    }
  }
  const children = (path: string) => edges.filter(edge => edge.parent === path)
  const parents = (path: string) => edges.filter(edge => edge.target === path)
  // Imported servers can have cycles or several links to the same menu. Keep
  // additional entrances visible, but expand each subtree only once.
  const routes = new Map<string, string[]>()
  const roots: string[] = []

  function visit(path: string, trail: string[]) {
    if (routes.has(path)) return
    if (!trail.length) {
      roots.push(path)
    }
    const route = [...trail, path]
    routes.set(path, route)
    for (const edge of children(path)) {
      visit(edge.target, route)
    }
  }

  if (main) {
    visit(main.path, [])
  }
  for (const menu of menus) {
    if (!parents(menu.path).length) {
      visit(menu.path, [])
    }
  }
  for (const file of [...menus, ...nodes]) {
    visit(file.path, [])
  }

  function reaches(start: string, goal: string) {
    const found = new Set([start])
    for (const path of found) {
      if (path === goal) return true
      for (const edge of children(path)) {
        found.add(edge.target)
      }
    }
    return false
  }

  return { roots, routes, edges, children, parents, main: main?.path, reaches }
}

function documentFor(files: ConfigFile[], path: string) {
  const file = files.find(f => f.path === path)
  if (!file) {
    throw new Error(t('找不到文件 {0}', path))
  }
  const parsed = parse(file.source)
  const inv = inventory(parsed, isShop(path), templateFor(parsed.root, files, stockTemplates))
  const save = () =>
    files.map(f => (f === file ? { ...file, source: serialize(parsed.doc), example: false } : f))
  return { inv, doc: parsed.doc, save }
}

function vacant(slot: Slot) {
  return !slot.entry && !slot.dynamic && !slot.placeholder && slot.auto === undefined
}

function filler(slot: Slot) {
  return (
    !slot.dynamic &&
    slot.entry?.kind === 'button' &&
    !slot.entry.name.trim() &&
    !slot.entry.config.actions &&
    slot.entry.item.id.endsWith('_PANE')
  )
}

export function entranceSlots(files: ConfigFile[], parent: string, original?: Link) {
  const { inv } = documentFor(files, parent)
  const currentButton = original?.parent === parent ? original.button : undefined
  return inv
    .slots(0)
    .filter(
      s => vacant(s) || filler(s) || (currentButton && !s.dynamic && s.entry?.id === currentButton),
    )
    .map(s => ({
      index: s.index,
      filler: !!filler(s),
      original: !!currentButton && s.entry?.id === currentButton,
    }))
    .sort(
      (a, b) =>
        Number(b.original) - Number(a.original) ||
        Number(a.filler) - Number(b.filler) ||
        distance(a.index) - distance(b.index),
    )

  function distance(index: number) {
    const y = Math.floor(index / 9) - Math.floor((inv.layout.length / 9 - 1) / 2)
    return Math.abs(y) * 9 + Math.abs((index % 9) - 4)
  }
}

function setBack(files: ConfigFile[], target: string, parent: string) {
  const { doc, inv, save } = documentFor(files, target)
  const slots = inv.slots(0)
  const action = { type: 'back', menu: fileId(parent) }
  for (const slot of slots) {
    const entry = slot.entry
    if (entry?.kind !== 'button') {
      continue
    }
    const actions = child(entry.config, 'actions')
    for (const [key, data] of Object.entries(actions)) {
      if (!isSection(data) || data.type !== 'back') {
        continue
      }
      if (entry.inherited) return files // History already works. Don't change a shared template.
      put(doc, [...entry.path, 'actions', key, 'menu'], fileId(parent))
      return save()
    }
  }
  const slot = slots.at(-5)
  const open = slot && vacant(slot) ? slot : slots.findLast(vacant)
  if (!open) {
    throw new Error(t('下级菜单没有可放置返回按钮的空槽位。请清空一个槽位或取消自动添加返回按钮。'))
  }
  addEntry(
    doc,
    inv,
    open,
    { 'display-item': { material: 'ARROW', name: t('&e返回上级') }, actions: { 1: action } },
    true,
  )
  return save()
}

export function unlink(files: ConfigFile[], link: Link) {
  const { doc, inv, save } = documentFor(files, link.parent)
  const entry = inv.buttons.get(link.button)
  const slots = inv.slots(0).filter(s => s.token.split('||').some(id => id.trim() === link.button))
  if (!entry || !link.direct || slots.length > 1 || slots[0]?.dynamic) {
    throw new Error(t('此入口使用复合动作、动态或重复槽位，请通过按钮的动作编辑器调整。'))
  }
  removeEntry(doc, inv, entry, slots[0])
  return save()
}

export interface Connection {
  parent: string
  target: string
  name: string
  icon: string
  slot: number
  back: boolean
  original?: Link
}

// The parent button and child's back link are one atomic workspace edit.
export function connect(files: ConfigFile[], input: Connection) {
  const { parent, target, name, icon, slot, back, original } = input
  const graph = hierarchy(files)
  if (!isBranch(parent) || !isNode(target) || !files.some(file => file.path === target)) {
    throw new Error(t('请选择上级菜单和目标。'))
  }
  if (graph.reaches(target, parent)) {
    throw new Error(t('此连接会形成循环，请更换上级菜单。'))
  }
  if (graph.parents(target).some(edge => edge.parent === parent && original?.parent !== parent)) {
    throw new Error(t('此菜单已有相同入口。'))
  }
  if (!name.trim() || !icon.trim()) {
    throw new Error(t('请填写入口名称并选择图标。'))
  }
  if (original && (!original.direct || original.target !== target)) {
    throw new Error(t('请在动作编辑器中修改该入口。'))
  }
  const existing =
    original && child(child(companion(files, original.parent), 'buttons'), original.button)
  const same = original?.parent === parent
  const next = original && !same ? unlink(files, original) : files
  const { doc, inv, save } = documentFor(next, parent)
  const slots = inv.slots(0)
  const to = slots[slot]
  const old = same && slots.find(s => s.entry?.id === original.button)
  const destination = old && old.index === slot
  if (!to || (!destination && !vacant(to) && !filler(to))) {
    throw new Error(t('请选择空槽位。'))
  }
  if (same) {
    const button = inv.buttons.get(original.button)
    if (!button || !old || old.dynamic) {
      throw new Error(t('该入口未绑定到固定槽位，请在布局中调整。'))
    }
    if (!destination) {
      const layout = [...inv.layout]
      layout[old.index] = to.token
      layout[to.index] = old.token
      writeLayout(doc, inv, layout)
    }
    put(doc, [...button.path, 'display-item', 'name'], name.trim())
    put(doc, [...button.path, 'display-item', 'material'], icon)
  } else {
    const display = { ...child(existing, 'display-item'), name: name.trim(), material: icon }
    const id = fileId(target)
    const action = isShop(target)
      ? { type: 'shop_menu', shop: id }
      : { type: 'open_menu', menu: id }
    const data = {
      ...existing,
      'display-item': display,
      actions: existing?.actions ?? { 1: action },
    }
    addEntry(doc, inv, { ...to, entry: undefined }, data, true)
  }
  const result = save()
  return back ? setBack(result, target, parent) : result
}
