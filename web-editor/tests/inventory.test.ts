import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import {
  addEntry,
  moveSlot,
  newProduct,
  removeEntry,
  renameEntry,
  resize,
  setAmount,
  setDisplay,
  setPrice,
} from '../src/lib/edits.ts'
import { examples, menuFile, pagedShop, shopFile } from '../src/lib/examples.ts'
import {
  importYaml,
  pack,
  projectFiles,
  readFiles,
  savedItems,
  templateFor,
} from '../src/lib/files.ts'
import { inventory, layoutRows, tokens } from '../src/lib/inventory.ts'
import { localize, nameFormats, richText } from '../src/lib/text.ts'
import { child, parse, serialize, YamlInputError } from '../src/lib/yaml.ts'
import { setLocale } from '../src/lib/i18n.ts'

setLocale('zh-CN')
const resources = new URL('../../plugin/src/main/resources/', import.meta.url)

function load(path: string) {
  return readFileSync(new URL(path, resources), 'utf8')
}

const yamlFiles = readdirSync(resources, { recursive: true, encoding: 'utf8' })
  .map(name => name.replaceAll('\\', '/'))
  .filter(name => name.endsWith('.yml'))

test('loose files infer their stock paths, including languages, shared rules and UI styles', () => {
  for (const path of yamlFiles) {
    assert.equal(importYaml(path.split('/').at(-1)!, load(path)).path, path)
  }
  const language = child(parse(load('languages/zh_CN.yml')).root, 'override-lang')
  assert.equal(localize('{lang:shop-title}', language), language['shop-title'])
  assert.equal(localize('{lang:unknown}', language), '{lang:unknown}')
})

test('all bundled shops resolve against the actual templates, including page two of blocks', () => {
  const paths = yamlFiles.filter(name => /^(shops|menus)\//.test(name))
  const files = paths.map(path => importYaml(path, load(path)))
  for (const file of files) {
    const data = parse(file.source)
    const shop = file.path.startsWith('shops/')
    const inv = inventory(data, shop, templateFor(data.root, files, {}))
    assert.equal(inv.fallback, false, file.path)
    assert.equal(inv.layout.length, Number(inv.menu.size))
    assert.equal(inv.slots(0).length, inv.layout.length)
    if (shop && !inv.menu['dynamic-layout']) {
      assert.deepEqual(inv.unplaced, [], file.path)
    }
  }
  const blocks = parse(load('shops/blocks.yml'))
  const inv = inventory(blocks, true, templateFor(blocks.root, files, {}))
  assert.equal(inv.pages, 2)
  assert.equal(inv.slots(1)[19].entry?.id, inv.order[21])
  assert.equal(inv.slots(0, true)[45].entry?.item.id, 'GRAY_STAINED_GLASS_PANE')
  assert.equal(inv.slots(1, true)[53].entry?.item.id, 'LIGHT_BLUE_STAINED_GLASS_PANE')
  moveSlot(blocks.doc, inv, inv.slots(0)[19], inv.slots(0)[20])
  assert.deepEqual(blocks.doc.getIn(['settings', 'menu-settings']), undefined)
  const after = parse(serialize(blocks.doc))
  assert.deepEqual(inventory(after, true, templateFor(after.root, files, {})).order.slice(0, 2), [
    'dirt',
    'grass_block',
  ])
})

test('editing a real shared price preserves quotes, product details and other rules', () => {
  const source = '# shop settings\n' + load('shops/minerals.yml')
  const data = parse(source)
  const entry = inventory(data, true).products.get('diamond')!
  setPrice(data.doc, entry, 'buy', '125.75', {})
  setDisplay(data.doc, entry, 'name', '&b蓝钻')
  const output = serialize(data.doc)
  assert.match(output, /^# shop settings/)
  const after = parse(output).doc
  assert.equal(after.getIn(['items', 'diamond', 'buy-prices', '1', 'amount']), '125.75')
  assert.equal(after.getIn(['items', 'diamond', 'buy-prices', '1', 'shared-price']), 'vault')
  assert.equal(after.getIn(['items', 'diamond', 'display-item', 'material']), 'DIAMOND')
  assert.equal(after.hasIn(['items', 'diamond', 'products', '1', 'name']), false)
  assert.equal(after.getIn(['items', 'diamond_block', 'buy-times-increment']), 9n)
  assert.equal(after.getIn(['items', 'diamond_block', 'shared-use-times']), 'minerals-diamond')
})

test('changing display colour preserves the name, formatting, placeholders and original field', () => {
  const data = parse(load('shops/minerals.yml'))
  const path = ['items', 'diamond', 'display-item']
  const label = '&l钻石 {player} &7× {amount}'
  data.doc.setIn(path, { material: 'DIAMOND', component: { 'item-name': '&b' + label } })
  const current = parse(serialize(data.doc))
  const entry = inventory(current, true).products.get('diamond')!
  const rgb = nameFormats(entry.name).replace('color', '&#ff8800')
  assert.equal(rgb, '&#ff8800' + label)
  assert.equal(nameFormats(rgb).replace('color', ''), label)
  assert.equal(nameFormats('§x§1§2§3§4§5§6钻石').replace('color', '&c'), '&c钻石')
  setDisplay(current.doc, entry, 'name', rgb)
  const updated = parse(serialize(current.doc)).doc
  assert.equal(updated.getIn([...path, 'component', 'item-name']), rgb)
  assert.equal(updated.hasIn([...path, 'name']), false)
})

test('MiniMessage colour changes keep nested styles and restore the outer preview', () => {
  const text = '<bold><red><i>星光</i></red>宝石</bold>'
  const rgb = nameFormats(text).replace('color', '<#2288ff>')
  assert.equal(rgb, '<bold><#2288ff><i>星光</i></#2288ff>宝石</bold>')
  assert.equal(nameFormats(rgb).replace('color', ''), '<bold><i>星光</i>宝石</bold>')
  const parts = richText(rgb + '&n&m售罄&r!')
  assert.deepEqual(
    parts.map(p => [p.text, p.color, p.bold, p.italic, p.underlined, p.strikethrough]),
    [
      ['星光', '#2288ff', true, true, false, false],
      ['宝石', '', true, false, false, false],
      ['售罄', '', false, false, true, true],
      ['!', '', false, false, false, false],
    ],
  )
})

test('fixed slots support quoted multi-character ids, repeated buttons, and a defined zero', () => {
  const row = '0`food_buy``food_sell`000000'
  assert.equal(tokens(row).length, 9)
  assert.deepEqual(layoutRows(tokens(row)), [row])
  const data = parse(
    "settings:\n  menu-settings:\n    size: 9\n    layout: ['" +
      row +
      "']\nitems:\n  food_buy: {}\n  food_sell: {}\nbuttons:\n  0:\n    display-item: { material: GLASS }\n",
  )
  const inv = inventory(data, true)
  assert.equal(inv.slots(0)[0].entry?.item.id, 'GLASS')
  removeEntry(data.doc, inv, inv.buttons.get('0')!, inv.slots(0)[0])
  const updated = parse(serialize(data.doc))
  const inv2 = inventory(updated, true)
  assert.equal(inv2.slots(0)[0].entry, undefined)
  assert.equal(inv2.slots(0)[8].entry?.id, '0')
  renameEntry(updated.doc, inv2, inv2.products.get('food_buy')!, 'breakfast')
  const inv3 = inventory(parse(serialize(updated.doc)), true)
  assert.equal(inv3.slots(0)[1].entry?.id, 'breakfast')
  assert.throws(() => tokens('00`oops'))
  assert.throws(() => inventory(parse('size: 18\nlayout: [abcdefghi]'), false))
})

test('new shops produce block YAML and do not overwrite a full row', () => {
  const data = parse(shopFile('test', '测试', 1).source)
  const inv = inventory(data, true)
  addEntry(data.doc, inv, inv.slots(0)[0], newProduct('EMERALD'), false)
  const output = serialize(data.doc)
  assert.match(output, /items:\n  emerald:\n/)
  const updated = parse(output)
  const item = inventory(updated, true).products.get('emerald')!
  setAmount(updated.doc, item, '16')
  setPrice(updated.doc, item, 'buy', '2', {}, { type: 'material', reference: 'DIAMOND' })
  setPrice(updated.doc, item, 'sell', '', {}, { type: 'shared-price', reference: 'vault-sell' })
  const after = parse(serialize(updated.doc)).doc
  const base = ['items', 'emerald']
  assert.equal(after.getIn([...base, 'display-item', 'amount']), 16n)
  assert.equal(after.getIn([...base, 'products', '1', 'amount']), 16n)
  assert.equal(after.getIn([...base, 'buy-prices', '1', 'material']), 'DIAMOND')
  assert.equal(after.hasIn([...base, 'buy-prices', '1', 'economy-plugin']), false)
  assert.equal(after.getIn([...base, 'sell-prices', '1', 'shared-price']), 'vault-sell')
  assert.equal(after.hasIn([...base, 'sell-prices', '1', 'amount']), false)
  const full = parse(examples().find(file => file.path === 'shops/general.yml')!.source)
  assert.throws(() => resize(full.doc, inventory(full, true), 9), /已用槽位/)
})

test('auto pagination appends products, keeps the footer, and uses file order for numeric ids', () => {
  const data = parse(pagedShop('pages', '分页', 2).source)
  for (let i = 0; i < 10; i++) {
    const current = parse(serialize(data.doc))
    const inv = inventory(current, true)
    addEntry(data.doc, inv, inv.slots(0)[i < 9 ? i : -1], newProduct('DIAMOND'), false)
  }
  const result = parse(serialize(data.doc))
  const inv = inventory(result, true)
  assert.equal(inv.pages, 2)
  assert.equal(inv.slots(1)[0].entry?.id, 'diamond_10')
  resize(result.doc, inv, 27)
  const resized = inventory(parse(serialize(result.doc)), true)
  assert.equal(resized.pages, 1)
  assert.equal(resized.slots(0)[9].entry?.id, 'diamond_10')
  assert.equal(resized.slots(0)[26].entry?.kind, 'next')
  const ordered = parse(
    'settings:\n  menu-settings: {size: 9, layout: [PP0000000], shop-items: [P]}\nitems:\n  10: {}\n  2: {}\n',
  )
  assert.deepEqual(inventory(ordered, true).order, ['10', '2'])
})

test('common menus link to shop ids and exports skip untouched samples in a real project', () => {
  const shops = Array.from({ length: 16 }, (_, n) => ({
    path: 'shops/id' + n + '.yml',
    name: '商店 ' + n,
    icon: 'BOOK',
  }))
  const menu = menuFile('main', '夜市大厅', 2, shops)
  assert.equal(menu.path, 'menus/common_menus/main.yml')
  const inv = inventory(parse(menu.source), false)
  assert.equal(inv.buttons.size, 16)
  const links = inv
    .slots(0)
    .filter(s => s.entry)
    .map(s => s.entry?.config.actions)
  assert.deepEqual(
    links,
    shops.map((_, n) => ({ 1: { type: 'shop_menu', shop: 'id' + n } })),
  )
  assert.throws(() => menuFile('overflow', '菜单', 1, shops), /空间不足/)
  assert.deepEqual(projectFiles([...examples(), menu]), [menu])
})

test('adding a saved ItemFormat product preserves its case-sensitive reference and inherited name', () => {
  const id = 'ItemFormatTestSword'
  const saved = savedItems([importYaml(id + '.yml', load('items/' + id + '.yml'))])
  const parsed = parse(shopFile('tools', '工具', 1).source)
  const inv = inventory(parsed, true, undefined, saved)
  addEntry(parsed.doc, inv, inv.slots(0)[0], newProduct(id), false)
  const updated = inventory(parse(serialize(parsed.doc)), true, undefined, saved)
  const entry = updated.slots(0)[0].entry!
  assert.equal(entry.product.material, id)
  assert.equal(entry.display.material, id)
  assert.equal(Object.hasOwn(entry.display, 'name'), false)
  assert.equal(entry.name, '究极测试剑')
})

test('zip round trip keeps paths and raw contents, including a file needing YAML repair', async () => {
  const files = [
    importYaml('bundle/shops/blocks.yml', load('shops/blocks.yml')),
    importYaml(
      'bundle/menus/shop_menu_templates/example-shop-menu.yml',
      load('menus/shop_menu_templates/example-shop-menu.yml'),
    ),
    importYaml('bundle/languages/broken.yml', 'a: one\na: two\n'),
    importYaml('bundle/config.yml', '\uFEFF# Windows configuration\r\nexample: true\r\n'),
  ]
  const zip = new File([new Uint8Array(pack(files))], 'project.zip')
  assert.deepEqual(await readFiles([zip]), files)
  assert.throws(
    () => parse(files[2].source),
    err => err instanceof YamlInputError && err.offset === 7,
  )
  assert.throws(() => importYaml('../bad.yml', 'key: value'), /路径/)
})
