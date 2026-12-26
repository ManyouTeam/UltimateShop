// Generate the editor's field catalogue from this checkout, not a second set
// of "example defaults". Inputs are read as data; the server is never run.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { parse, parseDocument } from 'yaml'
import { strFromU8, unzipSync } from 'fflate'
import { clientIds, editorPacks } from './languages.mjs'

const repo = new URL('../../', import.meta.url)
const source = path => readFileSync(new URL(path, repo), 'utf8')
const java = path => source('core/src/main/java/cn/superiormc/ultimateshop/' + path + '.java')
const registry = java('editor/EditorPresetRegistry')
const root = 'plugin/src/main/resources/'
const stock = {}
for (const file of readdirSync(new URL(root, repo), { recursive: true }).sort()) {
  const path = file.replaceAll('\\', '/')
  if (!path.endsWith('.yml') || path === 'plugin.yml') {
    continue
  }
  const raw = source(root + path)
  const doc = parseDocument(raw, { stringKeys: true })
  if (doc.errors.length) {
    throw new Error(path + ': ' + doc.errors[0].message)
  }
  stock[path] = raw
}

function registered(kind) {
  const matches = java('managers/' + kind + 'Manager').matchAll(
    new RegExp('registerNew' + kind + '\\("([^"]+)"', 'g'),
  )
  return Array.from(matches, match => match[1])
}

function block(text, start, end) {
  const from = text.indexOf(start)
  const to = text.indexOf(end, from + start.length)
  if (from < 0 || to < 0) {
    throw new Error('US preset block missing: ' + start + ' … ' + end)
  }
  return text.slice(from + start.length, to)
}

function method(name) {
  return block(registry, 'private static List<EditorPresetField> ' + name + '(', '\n    }')
}

function strings(text) {
  return Array.from(text.matchAll(/"([^"]+)"/g), m => m[1])
}

// A preset key can contain dots, e.g. settings.custom-command.description.
// Keep it intact here; the form can open each intermediate section.
function fields(text) {
  const entries = {}
  const calls =
    /(?:\b(field|choice|resetTime|conditionalSection|clickBinding)|new (EditorPresetField))\("([^"]+)"([\s\S]*?)(?=\);|\),\s*(?:\w+|new )|\)\s*\);|\)\s*$)/gm
  for (const [, call, , name, args] of text.matchAll(calls)) {
    if (name.startsWith('__')) {
      continue
    }
    const key = call === 'conditionalSection' ? strings(args)[0] : name
    let type = args.match(/EditorPresetFieldType\.([A-Z_]+)/)?.[1] ?? 'STRING'
    if (call === 'conditionalSection') {
      type = 'SECTION'
    }
    if (call === 'resetTime') {
      type = 'RESET'
    }
    if (call === 'clickBinding') {
      type = 'CLICK'
    }
    entries[key] = type
  }
  return entries
}

const presets = {}
for (const name of [
  'rootShop',
  'rootMenu',
  'visibility',
  'area',
  'header',
  'shopItem',
  'button',
  'limit',
  'clickEvent',
  'singleThing',
]) {
  presets[name] = fields(method(name + 'Fields'))
}
const ui = method('uiFields')
presets.uiProducts = fields(block(ui, 'if (path.endsWith', 'boolean menu'))
presets.uiPlacement = fields(block(ui, 'if (!menu)', 'List<EditorPresetField> fields'))
presets.ui = fields(ui.slice(ui.indexOf('List<EditorPresetField> fields')))
const theme = method('themeFields')
presets.theme = fields(theme.slice(theme.indexOf('default ->')))

function cases(src, prefix) {
  for (const [, names, body] of src.matchAll(
    /case ([^\n]+?) ->([\s\S]*?)(?=\s*case "|\s*default ->)/g,
  )) {
    for (const type of strings(names)) {
      presets[prefix + ':' + type] = fields(body)
    }
  }
}

cases(theme, 'theme')
for (const name of ['action', 'condition']) {
  const text = method(name + 'Fields')
  presets[name] = fields(text.slice(0, text.indexOf('switch (type)')))
  cases(text, name)
}
for (const key of [
  'SHOP_PAGE_BUTTON',
  'BUY_MORE_AMOUNT',
  'BUY_MORE_CONFIRM',
  'SEARCH_ACTION',
  'GLOBAL_USE_TIMES',
]) {
  presets[key] = fields(block(registry, 'case ' + key + ' ->', 'case '))
}
presets.sharedUseTimes = Object.fromEntries(
  Object.entries(presets.shopItem).filter(([key]) =>
    /^(buy|sell)-(limits|times-(reset|max))/.test(key),
  ),
)
// The wiki also lists integrations not bundled in this release. Show those
// separately and read currency-ID usage from the implementations we ship.
const hooks = java('managers/HookManager').matchAll(
  /registerNewEconomyHook\("([^"]+)",\s*new (\w+)\(/g,
)
const economyHooks = Object.fromEntries(
  Array.from(hooks, ([, id, name]) => {
    const hook = java('hooks/economy/' + name)
    return [id, /\bcurrencyID\b/.test(hook.replace(/String\s+currencyID/g, ''))]
  }),
)
const wiki = source('cn_docs/format/economyformat-tm.md')
const documented = block(wiki, '* economy-plugin', '\n').split('`')[1].split(/,\s*/)
const economies = [...new Set([...Object.keys(economyHooks), ...documented])]
const resetModes = strings(block(registry, 'String[] RESET_MODES = {', '};'))
const failTypes = block(java('methods/ProductTradeStatus'), 'enum Status {', '}')
  .trim()
  .split(/,\s*/)
const menuTypes = block(java('objects/menus/MenuType'), 'enum MenuType {', '}').trim().split(/,\s*/)

const formats = 'cn_docs/format/itemformat-tm/'
const components = {}
// The per-version test items omit components that need a special base item
// (a crossbow, bundle, head…). Include their own documented examples too.
const componentHelp = {}
const extraComponents = {}
const docs = source(formats + 'component-format.md').replaceAll('\r\n', '\n')
for (const entry of docs.split(/^## /m)) {
  const key = entry.match(/配置键：`component\.([\w-]+)`。/)?.[1]
  if (!key) {
    continue
  }
  const note = entry.split('\n\n')[2]
  if (note && !note.startsWith('```')) {
    componentHelp[key] = note.replace(/[`*]/g, '').split('。')[0] + '。'
  }
  if (!entry.split('\n')[0].includes('1.21.5+')) {
    continue
  }
  const sample = entry.match(/`{3}ya?ml\n([\s\S]+?)`{3}/i)?.[1]
  if (sample) {
    const value = parse(sample)?.component?.[key]
    if (value != null) {
      extraComponents[key] = value
    }
  }
}
for (const file of readdirSync(new URL(formats + 'examples/', repo))) {
  const version = file.match(/^paper-([\d.]+)-components\.yml$/)?.[1]
  if (version) {
    components[version] = {
      ...extraComponents,
      ...parse(source(formats + 'examples/' + file)).component,
    }
  }
}
const item = {}
for (const [, text] of source(formats + 'README.md').matchAll(
  /\x60{3}ya?ml\s*\n([\s\S]*?)\x60{3}/gi,
)) {
  const doc = parseDocument(text)
  if (doc.errors.length) {
    continue
  }
  const data = doc.toJS()
  if (data && !Array.isArray(data) && typeof data === 'object') {
    Object.assign(item, data)
  }
}
const { version, items } = JSON.parse(source('web-editor/.cache/vanilla.json'))
const jar = readFileSync(new URL('../.cache/minecraft/' + version + '-client.jar', import.meta.url))
const langFile = 'assets/minecraft/lang/en_us.json'
const componentsReport = JSON.parse(
  gunzipSync(
    readFileSync(
      new URL('../.cache/minecraft/' + version + '-item-components.json.gz', import.meta.url),
    ),
  ),
)
const itemDefaults = {}
for (const [id, data] of Object.entries(componentsReport)) {
  const attributes = data['minecraft:attribute_modifiers']
    .filter(m => m.display?.type !== 'hidden' && m.amount !== 0)
    .map(m => ({
      type: m.type.slice(10),
      slot: m.slot,
      amount: m.amount,
      operation: m.operation,
      name: m.id.startsWith('minecraft:base_') ? m.id : undefined,
    }))
  const durability = data['minecraft:max_damage']
  const rarity = data['minecraft:rarity']
  const scale = data['minecraft:potion_duration_scale']
  if (attributes.length || durability || rarity !== 'common' || scale) {
    itemDefaults[id] = {
      attributes: attributes.length ? attributes : undefined,
      durability,
      rarity,
      scale,
    }
  }
}
// Only the editor textures are extracted. The inventory renderer uses the
// same slot, glyph and widget coordinates as the pinned Java client.
const gui = new URL('../.cache/gui/', import.meta.url)
const assets = [
  'font/ascii',
  'gui/container/generic_54',
  ...['warning_button', 'warning_button_highlighted'].map(id => 'gui/sprites/dialog/' + id),
  ...[
    'button',
    'button_highlighted',
    'slider',
    'slider_highlighted',
    'slider_handle',
    'slider_handle_highlighted',
    'scroller',
    'scroller_background',
  ].map(id => 'gui/sprites/widget/' + id),
].map(path => 'assets/minecraft/textures/' + path + '.png')
const ids = {}
const registryFile =
  /^(?:data|assets)\/minecraft\/(banner_pattern|trim_pattern|trim_material|jukebox_song|instrument|damage_type|particles|blockstates)\/(\w+)\.json$/
const translations = unzipSync(jar, {
  filter(file) {
    const match = file.name.match(registryFile)
    if (match) {
      ;(ids[match[1]] ??= []).push(match[2])
    }
    return (
      file.name === langFile ||
      assets.includes(file.name) ||
      /^data\/minecraft\/(enchantment\/\w+|tags\/enchantment\/(curse|tooltip_order)|trim_material\/\w+)\.json$/.test(
        file.name,
      )
    )
  },
})
mkdirSync(gui, { recursive: true })
for (const path of assets) {
  writeFileSync(new URL(path.split('/').at(-1), gui), translations[path])
}
const english = JSON.parse(strFromU8(translations[langFile]))
const release = JSON.parse(source('web-editor/.cache/minecraft/' + version + '.json'))
const index = JSON.parse(
  source('web-editor/.cache/minecraft/assets-' + release.assetIndex.id + '.json'),
)
const sounds = JSON.parse(source('web-editor/.cache/minecraft/' + version + '-sounds.json'))

function itemNames(pack) {
  return Object.fromEntries(
    items.map(([id]) => {
      const key = 'minecraft.' + id.toLowerCase()
      return [id, pack['item.' + key] ?? pack['block.' + key] ?? pack['entity.' + key] ?? id]
    }),
  )
}

const definition = path => JSON.parse(strFromU8(translations['data/minecraft/' + path + '.json']))
const curses = definition('tags/enchantment/curse').values
const enchantments = definition('tags/enchantment/tooltip_order').values.map(key => {
  const id = key.slice(10)
  return { id, curse: curses.includes(key), max: definition('enchantment/' + id).max_level }
})
const trimColors = Object.fromEntries(
  ids.trim_material.map(id => [id, definition('trim_material/' + id).description.color]),
)

function registryNames(names) {
  const result = {}
  result.tooltip = Object.fromEntries(
    Object.entries(names).filter(([key]) =>
      /^(?:item\.(?:modifiers\.|color$|dyed$|durability$|unbreakable$|minecraft\.smithing_template\.upgrade$)|attribute\.modifier\.|enchantment\.level\.|effect\.(?:none|duration\.infinite)$|potion\.(?:with|potency|whenDrank)|item\.minecraft\.(?:splash_potion|lingering_potion|tipped_arrow)\.effect\.)/.test(
        key,
      ),
    ),
  )
  for (const prefix of [
    'attribute.name',
    'enchantment.minecraft',
    'effect.minecraft',
    'entity.minecraft',
    'biome.minecraft',
  ]) {
    const entries = Object.entries(names).filter(
      ([k]) => k.startsWith(prefix + '.') && /^\w+$/.test(k.slice(prefix.length + 1)),
    )
    result[prefix.split('.')[0]] = Object.fromEntries(
      entries.map(([k, v]) => [k.slice(prefix.length + 1), v]),
    )
  }
  for (const [group, values] of Object.entries(ids)) {
    result[group] = Object.fromEntries(
      values.sort().map(id => {
        const key =
          group === 'blockstates'
            ? 'block.minecraft.' + id
            : group === 'banner_pattern'
              ? 'block.minecraft.banner.' + id + '.white'
              : group === 'jukebox_song'
                ? 'jukebox_song.minecraft.' + id
                : group + '.minecraft.' + id
        return [id, names[key] ?? '']
      }),
    )
  }
  result.sound = Object.fromEntries(
    Object.entries(sounds).map(([key, value]) => [key, names[value.subtitle] ?? '']),
  )
  result.potion = Object.fromEntries(
    Object.entries(names)
      .filter(([key]) => key.startsWith('item.minecraft.potion.effect.'))
      .map(([key, value]) => [key.split('.').at(-1), value]),
  )
  return result
}

const gameNames = { en_US: registryNames(english) }
const materialNames = { en_US: itemNames(english) }
for (const id of clientIds) {
  const file = id.toLowerCase() + '.json'
  if (!index.objects['minecraft/lang/' + file]) {
    continue
  }
  const names = { ...english, ...JSON.parse(source('web-editor/.cache/minecraft/' + file)) }
  materialNames[id] = itemNames(names)
  gameNames[id] = registryNames(names)
}
// Keep item and effect IDs stable when a language pack contains extra names.
for (const [group, base] of Object.entries(gameNames.en_US)) {
  for (const registry of Object.values(gameNames)) {
    for (const id of Object.keys(registry[group])) {
      base[id] ??= id.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase())
    }
  }
  for (const registry of Object.values(gameNames)) {
    registry[group] = { ...base, ...registry[group] }
  }
}
const bridge = Array.from(
  source('cn_docs/format/itembridge.md').matchAll(/^\* \[([^\]]+)\]\(/gm),
  m => m[1],
)
const catalog = {
  itemDefaults,
  enchantments,
  trimColors,
  registry: gameNames,
  materialNames,
  bridge,
  stock,
  presets,
  item,
  components,
  componentHelp,
  economies,
  economyHooks,
  resetModes,
  failTypes,
  menuTypes,
  actions: registered('Action'),
  conditions: registered('Condition'),
}
mkdirSync(new URL('../.cache/', import.meta.url), { recursive: true })
writeFileSync(new URL('../.cache/locales.json', import.meta.url), JSON.stringify(editorPacks))
writeFileSync(new URL('../.cache/catalog.json', import.meta.url), JSON.stringify(catalog))
console.log(
  'US: %d files, %d actions, %d conditions, %d preset groups',
  Object.keys(stock).length,
  catalog.actions.length,
  catalog.conditions.length,
  Object.keys(presets).length,
)
