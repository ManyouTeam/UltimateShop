import test from 'node:test'
import assert from 'node:assert/strict'
import { applyValue, setApply } from '../src/lib/apply.ts'
import { economies, economyHooks } from '../src/lib/catalog.ts'
import { inventory } from '../src/lib/inventory.ts'
import {
  changeSource,
  checkPrice,
  disablePrices,
  localPrices,
  price,
  priceRule,
} from '../src/lib/prices.ts'
import { keys, parse, serialize } from '../src/lib/yaml.ts'

test('price overrides keep their positions and cannot outlive the selected trade counts', () => {
  const { doc } = parse('amount: 100\n')
  setApply(doc, [], 'apply', applyValue('apply', '1, 2, 3, 4'))
  setApply(doc, [], 'cost', applyValue('cost', '25.5, , 0', 4))
  assert.deepEqual(doc.toJS().cost, [25.5, -1, 0])
  assert.deepEqual(applyValue('cost', '0, -1', 2), [0, -1])
  assert.throws(() => applyValue('cost', '-2', 1))
  assert.throws(() => applyValue('cost', '1', 0))
  assert.throws(() => applyValue('cost', '1, 2', 1))
  setApply(doc, [], 'apply', [1, 3, 4])
  assert.deepEqual(doc.toJS().cost, [25.5, 0])
  setApply(doc, [], 'apply', [1])
  assert.deepEqual(doc.toJS().cost, [25.5])
  setApply(doc, [], 'apply', undefined)
  assert.equal(doc.has('cost'), false)
  assert.equal(doc.has('apply'), false)
  assert.equal(doc.get('amount'), 100n)
})

test('non-price apply fields leave unrelated costs intact', () => {
  const { doc } = parse('apply:\n  - 1\ncost:\n  - 10\n')
  setApply(doc, [], 'apply', undefined, false)
  assert.equal(doc.getIn(['cost', 0]), 10n)
})

test('price options include the documented hooks and flag plugins with currency IDs', () => {
  assert.deepEqual(
    economies.filter(k => !Object.hasOwn(economyHooks, k)),
    ['GamePoints'],
  )
  assert.deepEqual(
    economies.filter(k => economyHooks[k]),
    ['ExcellentEconomy', 'UltraEconomy', 'EcoBits', 'PEconomy', 'RedisEconomy', 'RoyaleEconomy'],
  )
  for (const name of economies) {
    const rule = priceRule('1', { 'economy-plugin': name, amount: 5 })
    assert.equal(rule.type, name)
    assert.equal(!!checkPrice(rule), !!economyHooks[name])
    assert.equal(checkPrice(priceRule('1', { ...rule.rule, 'economy-type': 'credits' })), '')
  }
})

test('individual buy prices preserve YAML order, source fields, comments and sell defaults', () => {
  const parsed = parse(`settings:
  menu-settings:
    size: 9
    layout: ['A00000000']
general-configs:
  prices:
    10:
      economy-plugin: Vault
      amount: '100' # comment
      placeholder: 'Pay {amount}'
      extension: true
    2: {economy-type: levels, amount: 3}
items:
  A: {}
`)
  const board = inventory(parsed, true)
  const item = board.products.get('A')!
  const buy = price(item, 'buy', board.general)
  assert.deepEqual(
    buy.list.map(row => row.key),
    ['10', '2'],
  )
  const group = localPrices(parsed.doc, item, buy)
  const at = [...group, '10']
  changeSource(parsed.doc, at, buy.rule, 'material', 'DiamondTicket')
  setApply(parsed.doc, at, 'apply', applyValue('apply', '1，3, 5'))
  setApply(parsed.doc, at, 'cost', applyValue('cost', '10, 9.5, 8'))
  const output = serialize(parsed.doc)
  const next = parse(output)
  const rule = next.doc
  assert.equal(rule.getIn([...at, 'material']), 'DiamondTicket')
  assert.equal(rule.getIn([...at, 'extension']), true)
  assert.equal(rule.getIn([...at, 'placeholder']), 'Pay {amount}')
  assert.equal(rule.getIn([...at, 'amount']), '100')
  assert.equal(rule.getIn([...at, 'apply', 2]), 5n)
  assert.equal(rule.getIn([...at, 'cost', 1]), 9.5)
  assert.equal(rule.hasIn([...at, 'economy-plugin']), false)
  assert.deepEqual(keys(rule, group), ['10', '2'])
  assert.equal(output.split('# comment').length, 3)
  assert.equal(
    price(inventory(next, true).products.get('A')!, 'sell', board.general).currency,
    'Vault',
  )
  disablePrices(rule, item, 'buy', board.general)
  assert.equal(
    price(inventory(parse(serialize(rule)), true).products.get('A')!, 'buy', board.general).enabled,
    false,
  )
  assert.throws(() => applyValue('apply', '1.5,2'))
  assert.throws(() => applyValue('end-apply', '3.5'))
})
