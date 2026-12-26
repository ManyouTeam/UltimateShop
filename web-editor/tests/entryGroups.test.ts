import assert from 'node:assert/strict'
import test from 'node:test'
import { groupFor } from '../src/lib/entryGroups.ts'
import { sectionFor } from '../src/lib/schema.ts'

test('product fields include every section and respect custom ID-based condition keys', () => {
  const config = {
    conditions: {
      'display-item-key': 'appearance-requirements',
      'products-key': 'reward-requirements',
      'buy-prices-key': 'payer',
      'sell-prices-key': 'payee',
    },
  }
  const { fields } = sectionFor('shops/demo.yml', { items: { gem: {} } }, ['items', 'gem'], config)
  const expected = {
    display: ['display-item', 'appearance-requirements', 'dialog', 'ui'],
    contents: ['products', 'reward-requirements', 'buy-more', 'product-mode'],
    prices: ['buy-prices', 'sell-prices', 'price-mode', 'payer', 'payee'],
    limits: ['buy-times-reset-mode', 'shared-use-times', 'limits-conditions'],
    rules: ['conditions', 'buy-conditions', 'sell-actions', 'click-event'],
  }
  for (const [group, keys] of Object.entries(expected)) {
    for (const key of keys) {
      assert.ok(fields.has(key), key)
      assert.equal(groupFor(key, config, true), group, key)
    }
  }
  assert.equal(groupFor('actions', config, false), 'rules')
  assert.equal(groupFor('display-item', config, false), 'display')
})
