import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog, stockRoot, stockTemplates, stockWorkspace } from '../src/lib/catalog.ts'
import { fileId, fileName, isShop, templateFor } from '../src/lib/files.ts'
import {
  amountLimit,
  entryLore,
  gameEntries,
  infoActions,
  previewPrice,
  rendererText,
} from '../src/lib/game.ts'
import { setDisplay } from '../src/lib/edits.ts'
import { inventory } from '../src/lib/inventory.ts'
import { arrangeUI, graphicalSlots, graphicalStyle } from '../src/lib/menuUI.ts'
import { createSession, previewSlots, searchProducts } from '../src/lib/preview.ts'
import { gameLanguage, localize } from '../src/lib/text.ts'
import { child, createYaml, parse, type Section } from '../src/lib/yaml.ts'
import { setLocale } from '../src/lib/i18n.ts'

setLocale('zh-CN')
const files = stockWorkspace()
const config = stockRoot('config.yml')
const en = gameLanguage('en_US')
const zh = gameLanguage('zh_CN')

function board(path: string, settings = config) {
  const data = parse(catalog.stock[path])
  return inventory(
    data,
    isShop(path),
    templateFor(data.root, files, stockTemplates),
    undefined,
    fileId(path),
    settings,
  )
}

test('the preview language changes implicit material names, never user labels or source files', () => {
  const shop = board('shops/farming.yml')
  const wheat = (language: string) =>
    previewSlots(shop, 0, 'form', language, [], false).find(
      slot => slot.entry?.id === 'wheat_seeds',
    )!.entry!.name
  assert.equal(wheat('en_US'), 'Wheat Seeds')
  assert.equal(wheat('zh_CN'), '小麦种子')
  const partial = gameLanguage('zh_CN', { 'override-lang': { 'shop-title': 'Our custom shop' } })
  const main = files.find(f => f.path === 'menus/common_menus/main.yml')!
  assert.equal(fileName(main, stockRoot(main.path), partial), 'Our custom shop')
  assert.equal(localize('{lang:farming-shop-name}', partial), '农作物商店')
  assert.equal(localize('{lang:farming-shop-name}', gameLanguage('missing')), 'Farming Shop')
  assert.equal(
    rendererText(shop.menu, config, 'bedrock', 'info.buttons.back', en).endsWith('Back'),
    true,
  )
})

test('one menu can hide separate slots in each renderer and retain the real selection indices', () => {
  const button = (name: string, visibility: Section = {}, hide = false) => ({
    'display-item': { material: 'PAPER', name, bedrock: { hide } },
    'menu-visibility': visibility,
  })
  const menu = inventory(
    parse(
      createYaml({
        size: 9,
        layout: ['abcd00000'],
        dialog: { layout: 'item-action-list' },
        buttons: {
          a: button('A', { form: false }),
          b: button('B', { 'item-action-list': false }),
          c: button('C', { inventory: false }, true),
          d: button('D', { dialog: false, 'item-action-list': true }),
          0: button(' '),
        },
      }),
    ),
    false,
  )
  const java = gameEntries(menu.slots(0, true, 'dialog'), menu, config, false)
  const form = gameEntries(menu.slots(0, true, 'form'), menu, config, true)
  assert.deepEqual(
    java.map(row => row.slot.index),
    [0, 2, 3],
  )
  assert.ok(java.every(row => row.itemRow))
  assert.deepEqual(
    form.map(row => row.entry.name),
    ['B', 'D'],
  )
  assert.ok(!menu.slots(0, true, 'inventory')[2].entry)
  assert.equal(menu.slots(0)[2].entry!.id, 'c')
})

test('quantity, exact decimal totals, shared price conditions and click actions follow the product', () => {
  const shop = board('shops/farming.yml')
  const item = shop.products.get('wheat_seeds')!
  assert.equal(previewPrice(item, 'sell', shop, files, en, 7), '2.8$')
  assert.equal(previewPrice(item, 'buy', shop, files, en, 7), '7$')
  assert.equal(amountLimit(item, shop, config), 693)
  const tuned = {
    ...item,
    config: {
      ...item.config,
      'buy-more-menu': { 'max-amount': 12 },
      'click-event': { sell: 'LEFT', 'select-amount': 'RIGHT' },
      'add-lore': [
        '@t[form]form',
        '@t[dialog,ore]dialog',
        '@r[vault-sell,other]{sell-price}',
        '@r{custom_sell_5h}',
        '(@a)not purchasable',
        '@t[inventory]chest',
      ],
    },
  }
  assert.equal(amountLimit(tuned, shop, config), 12)
  assert.deepEqual(
    infoActions(tuned, shop, config).map(a => a.key),
    ['sell', 'buy-more', 'back'],
  )
  assert.deepEqual(entryLore(tuned, shop, files, config, 'form', en, 7), ['form', '2.8$', '0'])
  assert.deepEqual(entryLore(tuned, shop, files, config, 'dialog', zh), ['dialog', '0.4$', '0'])
})

test('search and favorites keep their source shop and are isolated between preview sessions', () => {
  const shop = board('shops/farming.yml')
  const search = board('menus/search_menus/search.yml')
  const favorites = board('menus/favourite_menus/favourite.yml')
  const results = searchProducts([shop], '小麦', 'dialog', en, true)
  assert.equal(results.length, 2)
  const slots = previewSlots(search, 0, 'dialog', 'en_US', results, false)
  const hits = slots.filter(slot => slot.origin)
  assert.equal(hits[0].origin, shop)
  assert.deepEqual(
    hits.map(slot => slot.entry?.name),
    ['Wheat Seeds', 'Wheat'],
  )
  assert.ok(!gameEntries(slots, search, config, false).some(row => row.entry.kind === 'special'))
  const session = createSession()
  for (const { entry } of results) {
    assert.ok(session.add(shop, entry))
  }
  assert.equal(session.add(shop, results[0].entry), false)
  session.change(0, 'backward')
  session.change(1, 'remove')
  const list = previewSlots(favorites, 0, 'form', 'en_US', session.state.favorites, true)
  assert.equal(list.find(s => s.origin)?.entry?.id, 'wheat')
  assert.ok(list.some(s => s.entry?.path[0] === 'empty-item'))
  assert.equal(createSession().state.favorites.length, 0)
})

test('Ore places all products across grid pages and rejects overlapping or invalid areas', () => {
  const force = { menu: { 'force-ui': { enabled: true, type: 'ore' } } }
  const shop = board('shops/blocks.yml', force)
  assert.equal(shop.dialogLayout, 'ore')
  assert.equal(board('menus/search_menus/search.yml', force).dialogLayout, 'multi-action')
  const ui = graphicalStyle(shop.menu, force, files)
  const slots = graphicalSlots(shop, 'en_US')
  const result = arrangeUI(slots, ui)
  assert.equal(result.pages, 7)
  assert.equal(result.widgets.filter(w => w.entry.kind === 'product').length, shop.products.size)
  const main = board('menus/common_menus/main.yml', force)
  const placed = graphicalSlots(main, 'en_US')
  const first = placed.find(s => s.entry?.id === 'A')!
  const other = placed.find(s => s.entry?.id === 'B')!
  other.entry = { ...other.entry!, config: first.entry!.config }
  assert.throws(() => arrangeUI(placed, graphicalStyle(main.menu, force, files)), /网格位置/)
  const invalid = { ...ui, layout: { ...child(ui, 'layout'), canvas: { width: 648, height: 404 } } }
  assert.throws(() => arrangeUI(slots, invalid), /画布/)
})

test('lore groups identical price templates and expands only trailing price tokens with the configured separator', () => {
  const data = parse(
    createYaml({
      items: {
        gem: {
          'display-item': {
            material: 'DIAMOND',
            component: { lore: ['Original {amount}', '{buy-price}'] },
          },
          'price-mode': 'CLASSIC_ALL',
          'buy-prices': {
            coins: { 'economy-plugin': 'Vault', amount: 0.1, placeholder: '{amount} coins' },
            fee: { 'economy-plugin': 'Vault', amount: 0.2, placeholder: '{amount} coins' },
            xp: { 'economy-type': 'exp', amount: 4, placeholder: '{amount} {display}' },
          },
          'sell-prices': {
            vault: { 'shared-price': 'vault', amount: 2 },
            points: { 'economy-plugin': 'PlayerPoints', amount: 1, placeholder: '{amount} points' },
          },
          'add-lore': ['@aBuy: {buy-price}', '@bSell: {sell-price}', 'Total: {buy-price}!'],
        },
      },
    }),
  )
  const shop = inventory(data, true)
  const gem = shop.products.get('gem')!
  const settings = {
    placeholder: { price: { 'split-symbol-all': ';;', 'replace-new-line-symbol': ' / ' } },
  }
  const lines = entryLore(gem, shop, files, settings, 'inventory', en, 2)
  assert.deepEqual(lines, [
    'Original 2',
    '{buy-price}',
    'Buy: 0.6 coins',
    'Buy: 8 exp',
    'Sell: 4 Coins',
    'Sell: 2 points',
    'Total: 0.6 coins / 8 exp!',
  ])
  const inline = entryLore(gem, shop, files, config, 'inventory', zh)
  assert.equal(inline[2], 'Buy: 0.3 coins, 4 exp')
  const any = { ...gem, config: { ...gem.config, 'price-mode': 'CLASSIC_ANY' } }
  assert.equal(entryLore(any, shop, files, settings, 'inventory', en)[2], 'Buy: 0.1 coins')
  setDisplay(data.doc, gem, 'lore', ['Edited'])
  const saved = data.doc.toJS().items.gem
  assert.deepEqual(saved['display-item'].component.lore, ['Edited'])
  assert.equal(saved['display-item'].lore, undefined)
  assert.deepEqual(saved['add-lore'], gem.config['add-lore'])
})
