import assert from 'node:assert/strict'
import test from 'node:test'
import { examples, menuFile } from '../src/lib/examples.ts'
import { connect, hierarchy } from '../src/lib/hierarchy.ts'
import { bundleFiles, followRename } from '../src/lib/references.ts'
import { setLocale } from '../src/lib/i18n.ts'

setLocale('zh-CN')
test('a nested menu cannot link to its ancestors; renames preserve its children and incoming links', () => {
  const main = 'menus/common_menus/main.yml'
  const market = 'menus/common_menus/market.yml'
  const shop = 'shops/general.yml'
  const samples = examples()
  assert.ok(samples.find(file => file.path === 'config.yml')?.source)
  const next = menuFile('tools', 'Tools', 3, [])
  const files = connect([...samples, next], {
    parent: market,
    target: next.path,
    icon: 'IRON_PICKAXE',
    name: 'Tools',
    slot: 2,
    back: true,
  })
  const graph = hierarchy(files)
  assert.deepEqual(graph.routes.get(shop), [main, market, shop])
  assert.deepEqual(graph.routes.get(next.path), [main, market, next.path])
  assert.throws(
    () =>
      connect(files, {
        parent: next.path,
        target: main,
        name: 'Loop',
        icon: 'PAPER',
        slot: 0,
        back: false,
      }),
    /循环/,
  )
  const renamed = 'menus/common_menus/daily.yml'
  const moved = followRename(files, market, renamed)
  assert.deepEqual(hierarchy(moved).routes.get(next.path), [main, renamed, next.path])
  assert.match(moved.find(f => f.path === shop)!.source, /menu: daily/)
  assert.doesNotMatch(moved.find(f => f.path === main)!.source, /menu: market/)
  // Editing a menu brings in all linked examples, but never an unrelated server config.
  assert.deepEqual(
    new Set(bundleFiles(moved).map(f => f.path)),
    new Set(moved.filter(f => f.path !== 'config.yml').map(f => f.path)),
  )
})
