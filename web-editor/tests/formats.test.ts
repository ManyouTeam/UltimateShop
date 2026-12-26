import assert from 'node:assert/strict'
import test from 'node:test'
import { actionNames, catalog, conditionNames, stockRoot } from '../src/lib/catalog.ts'
import { changeRule, newRule } from '../src/lib/formats.ts'
import { helpFor } from '../src/lib/help.ts'
import { setLocale, t } from '../src/lib/i18n.ts'
import { inputFor } from '../src/lib/inputs.ts'
import { packRecord, unpackRecord, type ItemRecord } from '../src/lib/itemRecords.ts'
import { fieldRequirements, resetRequirements } from '../src/lib/requirements.ts'
import { describe, isItemField, sectionFor } from '../src/lib/schema.ts'
import { createYaml, isSection, parse, section, serialize, type Section } from '../src/lib/yaml.ts'

setLocale('zh-CN')
test('requirement tags follow the selected source, rule and Paper component version', () => {
  const config = sectionFor('config.yml', {}, [])
  assert.equal(fieldRequirements(config, 'debuild-item-method', 'LEGACY'), undefined)
  assert.deepEqual(fieldRequirements(config, 'debuild-item-method', 'COMPONENT'), {
    premium: true,
    paper: '1.21.6',
  })
  const menu = sectionFor('config.yml', {}, ['menu'])
  assert.deepEqual(fieldRequirements(menu, 'title-update'), {
    premium: true,
    plugin: 'PacketEvents',
  })
  const product = ['items', 'axe']
  const shop = 'shops/demo.yml'
  const item = sectionFor(shop, {}, [...product, 'display-item'])
  assert.deepEqual(fieldRequirements(item, 'nbt'), { premium: true, plugin: 'NBTAPI' })
  const component = sectionFor(shop, {}, [...product, 'display-item', 'component'])
  assert.deepEqual(fieldRequirements(component, 'food'), { paper: '1.21.5' })
  assert.deepEqual(fieldRequirements(component, 'attack-animation'), { paper: '26.3' })
  const actions = sectionFor(shop, {}, [...product, 'buy-actions'])
  assert.deepEqual(fieldRequirements(actions, '1', { type: 'chance' }), { premium: true })
  assert.equal(fieldRequirements(actions, '1', { type: 'sound' }), undefined)
  const prices = sectionFor(shop, {}, [...product, 'buy-prices'])
  assert.deepEqual(fieldRequirements(prices, '1', { 'economy-plugin': 'Vault' }), {
    plugin: 'Vault',
  })
  assert.equal(resetRequirements('TIMED', '12:00:00'), undefined)
  assert.deepEqual(resetRequirements('TIMED', '12:00:00;;18:00:00'), { premium: true })
})

test('every action and condition from the plugin registry has typed fields and localized help', () => {
  setLocale('en')
  try {
    for (const kind of ['action', 'condition'] as const) {
      const types = kind === 'action' ? catalog.actions : catalog.conditions
      const names = kind === 'action' ? actionNames : conditionNames
      assert.deepEqual(Object.keys(names).sort(), [...types].sort())
      for (const type of types) {
        const group = 'buy-' + kind + 's'
        const root = { items: { product: { [group]: { 1: newRule(kind, type) } } } }
        const ctx = sectionFor('shops/example.yml', root, ['items', 'product', group, '1'])
        assert.equal(ctx.kind, kind)
        assert.doesNotMatch(names[type], /\p{Script=Han}/u)
        for (const [key, field] of ctx.fields) {
          const value = section(ctx.data)[key] ?? field.sample
          const guide = helpFor(ctx, field, value)
          assert.ok(guide, type + '.' + key)
          assert.doesNotMatch(field.title + guide, /\p{Script=Han}/u, type + '.' + key)
          if (key === 'type') {
            assert.equal(inputFor(ctx, key, field, value, [], root).type, 'select')
          }
        }
      }
    }
    assert.equal(t('已移除 {0}', '钻石 {1}'), 'Removed 钻石 {1}')
  } finally {
    setLocale('zh-CN')
  }
})

test('amount and mode controls depend on the containing format, not only the YAML key', () => {
  const product = {
    'price-mode': 'CLASSIC_ALL',
    'product-mode': 'CLASSIC_ALL',
    'display-item': { material: 'DIAMOND', amount: 1 },
    'buy-prices': { 1: { amount: '25 + {buy-times-player}' } },
    'buy-actions': { 1: newRule('action', 'chance'), 2: newRule('action', 'sound') },
    'buy-conditions': { 1: newRule('condition', 'placeholder') },
  }
  const root = { items: { product } }

  function spec(key: string, ...path: string[]) {
    const ctx = sectionFor('shops/demo.yml', root, ['items', 'product', ...path])
    const value = section(ctx.data)[key]
    const field = describe(ctx, key, value)
    return {
      input: inputFor(ctx, key, field, value, [], root).type,
      note: helpFor(ctx, field, value),
      name: field.title,
    }
  }

  assert.equal(spec('amount', 'display-item').input, 'quantity')
  assert.equal(spec('amount', 'buy-prices', '1').input, 'formula')
  assert.equal(spec('rate', 'buy-actions', '1').input, 'percent')
  assert.equal(spec('sound', 'buy-actions', '2').input, 'reference')
  assert.equal(spec('placeholder', 'buy-conditions', '1').input, 'expression')
  assert.equal(spec('menu-visibility').name, '界面可见性')
  assert.equal(spec('price-mode').input, 'combination')
  assert.match(spec('price-mode').note, /固定单价/)
  assert.notEqual(spec('price-mode').note, spec('product-mode').note)
})

test('SingleThing keeps item attributes separate from amounts, actions and price rules', () => {
  const item = { material: 'DIAMOND', amount: 2, name: '星光', component: {} }
  const root = { items: { gem: { products: { 1: item }, 'buy-prices': { 1: item } } } }
  for (const ctx of [
    sectionFor('shops/demo.yml', root, ['items', 'gem', 'products', '1']),
    sectionFor('shops/demo.yml', root, ['items', 'gem', 'buy-prices', '1']),
    sectionFor('shared_prices/gem.yml', item, []),
  ]) {
    const keys = [...ctx.fields.keys()]
    const attributes = keys.filter(isItemField)
    const rules = keys.filter(key => !isItemField(key))
    for (const key of [
      'material',
      'hook-item',
      'name',
      'lore',
      'component',
      'enchants',
      'sprite',
    ]) {
      assert.ok(attributes.includes(key), ctx.kind + '.' + key)
    }
    for (const key of [
      'amount',
      'min-amount',
      'max-amount',
      'give-actions',
      'require-conditions',
    ]) {
      assert.ok(rules.includes(key), ctx.kind + '.' + key)
    }
    assert.equal(rules.includes('apply'), ctx.kind === 'price')
    assert.equal(rules.includes('shared-price'), ctx.kind === 'price')
  }
})

test('changing a nested action removes its old parameters but preserves plugin extensions', () => {
  const action = { ...newRule('action', 'sound'), 'extension-key': 'server-only' }
  const data = parse(
    createYaml({
      items: { p: { 'buy-actions': { 1: { type: 'delay', actions: { 1: action } } } } },
    }),
  )
  const path = ['items', 'p', 'buy-actions', '1', 'actions', '1']
  const ctx = sectionFor('shops/demo.yml', data.root, path)
  changeRule(data.doc, ctx, 'shop_menu')
  const changed = parse(serialize(data.doc))
  assert.deepEqual(sectionFor('shops/demo.yml', changed.root, path).data, {
    type: 'shop_menu',
    shop: '',
    'extension-key': 'server-only',
  })
})

test('ItemFormat and FormUI compound records round trip without losing namespaces or embedded separators', () => {
  const examples: [ItemRecord, string][] = [
    ['effect', 'minecraft:speed, 80, 2, false, true, false'],
    ['foodEffect', 'minecraft:speed, 80, 2, false, true, false, 0.5'],
    ['pattern', 'minecraft:flower: GREEN'],
    ['tool', 'minecraft:stone, minecraft:deepslate, 22.5, true'],
    ['image', 'url;;https://example.org/image.png?key=a;;b'],
    ['hook', 'SWORD;;MY_CUSTOM_SWORD'],
    ['namespace', 'namespace:rare_item'],
  ]
  for (const [type, text] of examples) {
    assert.equal(packRecord(unpackRecord(text, type), type), text)
  }
})

test('all plugin languages parse; the Chinese and English packs have the same keys and parameters', () => {
  for (const path of Object.keys(catalog.stock).filter(name => name.startsWith('languages/'))) {
    assert.ok(isSection(stockRoot(path)['override-lang']), path)
  }

  function parameters(root: Section) {
    const out: Record<string, string[]> = {}

    function visit(value: Section, prefix: string) {
      for (const [key, field] of Object.entries(value)) {
        const path = prefix + key
        if (isSection(field)) {
          visit(field, path + '.')
        } else {
          out[path] = [...new Set(String(field).match(/\{[\w:-]+\}/g))].sort()
        }
      }
    }

    visit(root, '')
    return out
  }

  assert.deepEqual(
    parameters(stockRoot('languages/zh_CN.yml')),
    parameters(stockRoot('languages/en_US.yml')),
  )
})
