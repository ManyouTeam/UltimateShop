import assert from 'node:assert/strict'
import test from 'node:test'
import {
  languages,
  languageId,
  matchLanguage,
  setLocale,
  t,
  translateFor,
} from '../src/lib/i18n.ts'
import { material, materialName } from '../src/lib/materials.ts'
import { catalog, scopeOf, scopePath } from '../src/lib/catalog.ts'
import { describe, sectionFor } from '../src/lib/schema.ts'
import { gameLanguage, localize } from '../src/lib/text.ts'

test('browser preferences match in order, including regional, case and script variants', () => {
  assert.equal(matchLanguage(['es-MX', 'zh-CN']), 'es-ES')
  assert.equal(matchLanguage(['de_AT', 'en-US']), 'de-DE')
  assert.equal(matchLanguage(['zh-hans-SG']), 'zh-CN')
  assert.equal(matchLanguage(['en-GB', 'zh-CN']), 'en-US')
  assert.equal(matchLanguage(['xx-invalid!', 'xx-XX', 'pT-br']), 'pt-BR')
  assert.equal(matchLanguage(['xx-XX']), 'en-US')
  assert.equal(matchLanguage([]), 'en-US')
  assert.equal(translateFor('xx_XX', '商品属性'), 'Product')
})

test('every interface pack resolves its default language template and consistent registry IDs', () => {
  const registry = Object.keys(catalog.registry.en_US.enchantment)
  for (const { tag, name } of languages) {
    setLocale(tag)
    assert.ok(name && t('跟随浏览器'))
    assert.ok(Object.hasOwn(catalog.stock, scopePath(scopeOf('languages/test.yml'))))
    assert.deepEqual(Object.keys(catalog.vanilla.enchantment), registry)
    assert.equal(material('diamond').name, materialName('DIAMOND', languageId.value))
    const ctx = sectionFor('shops/demo.yml', { items: { ruby: { 'price-mode': 'ANY' } } }, [
      'items',
      'ruby',
    ])
    assert.ok(describe(ctx, 'price-mode', 'ANY').title)
  }
  setLocale('es-MX')
  assert.equal(t('导入'), 'Importar')
  assert.equal(material('DIAMOND').name, 'Diamante')
  assert.equal(materialName('DIAMOND', 'de_DE'), 'Diamant')
  assert.equal(t('已移除 {0}', '源 {0}').includes('源 {0}'), true)
  assert.equal(localize('{lang:shop-title}', gameLanguage('en_US')), 'Server Market')
})
