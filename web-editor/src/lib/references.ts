import { t } from './i18n.ts'
import { scopeOf } from './catalog.ts'
import { fileId, projectFiles, rootOf, type ConfigFile } from './files.ts'
import { isSection, parse, put, serialize, str, type NodePath, type Section } from './yaml.ts'

interface Reference {
  id: string
  scopes: string[]
  path: NodePath
}

const menuScopes = ['menu', 'search', 'favourite', 'itemSell']
const cache = new WeakMap<ConfigFile, Reference[]>()
// Only rewrite typed, literal references. A command, a placeholder or a message
// containing a shop id is not a reference that can be renamed unambiguously.
export function references(file: ConfigFile) {
  const saved = cache.get(file)
  if (saved) return saved
  const list: Reference[] = []
  const scope = scopeOf(file.path).id

  function visit(value: unknown, path: NodePath, owner: Section = {}) {
    if (Array.isArray(value)) {
      value.forEach((v, i) => visit(v, [...path, i], owner))
      return
    }
    if (isSection(value)) {
      for (const [key, v] of Object.entries(value)) {
        visit(v, [...path, key], value)
      }
      return
    }
    const id = str(value)
    if (!id || /[%{}]/.test(id)) return
    const key = path.at(-1)
    const field = path.join('.')
    const add = (...scopes: string[]) => list.push({ id, scopes, path })
    if (scope === 'shop' && field === 'settings.menu') {
      add('template')
    } else if (key === 'shared-price') {
      add('price')
    } else if (key === 'shared-use-times' || key === 'use-times-group') {
      add('shared')
    } else if (key === 'material') {
      add('item')
    } else if (key === 'shop' && owner.type) {
      add('shop')
    } else if (key === 'menu' && /^(?:open_menu|back|menu)$/.test(str(owner.type))) {
      add(...menuScopes)
    } else if (key === 'menu' && str(owner.type).endsWith('_favourite')) {
      add('favourite', 'menu')
    } else if (key === 'menu' && path.includes('buy-more-menu')) {
      add('more')
    } else if (key === 'style' && ['ui', 'force-ui'].includes(str(path.at(-2)))) {
      add('ui')
    } else if (key === 'placeholder' && owner.type === 'add_custom_placeholder') {
      add('custom')
    } else if (scope === 'config') {
      if (field === 'menu.auto-open.menu') {
        add(...menuScopes)
      } else if (field.startsWith('menu.search-gui.menu.')) {
        add('search', 'menu')
      } else if (field.startsWith('menu.favourite-gui.menu.')) {
        add('favourite', 'menu')
      } else if (field === 'sell.price-modifier.item-sell-menu.menu') {
        add('itemSell', 'menu')
      } else if (field === 'config-files.language') {
        add('language')
      } else if (/^placeholder\.auto-settings\..*\.(?:buy|sell)-placeholder$/.test(field)) {
        add('conditional')
      } else if (field.includes('.black-shops.')) {
        add('shop')
      }
    }
  }

  if (!['language', 'glyph'].includes(scope)) {
    visit(rootOf(file), [])
  }
  cache.set(file, list)
  return list
}

export function targets(ref: Reference, path: string) {
  return fileId(path) === ref.id && ref.scopes.includes(scopeOf(path).id)
}

export function referrers(files: ConfigFile[], path: string) {
  return files.filter(f => f.path !== path && references(f).some(r => targets(r, path)))
}

export function followRename(files: ConfigFile[], oldPath: string, newPath: string) {
  if (oldPath === newPath) return files
  if (files.some(f => f.path !== oldPath && f.path.toLowerCase() === newPath.toLowerCase())) {
    throw new Error(t('该文件 ID 已被占用。'))
  }
  return files.map(file => {
    const updated = file.path === oldPath ? { ...file, path: newPath, example: false } : file
    const refs = references(file).filter(ref => targets(ref, oldPath))
    if (!refs.length) return updated
    const { doc } = parse(file.source)
    for (const ref of refs) {
      put(doc, ref.path, fileId(newPath))
    }
    return { ...updated, source: serialize(doc), example: false }
  })
}

// Include linked starter files transitively, without polluting imported projects
// with the unrelated demo shops. Works with shared children and back links.
export function bundleFiles(files: ConfigFile[]) {
  const included = new Set(projectFiles(files))
  const optional = files.filter(f => !included.has(f))
  for (const file of included) {
    for (const ref of references(file)) {
      for (const other of optional) {
        if (targets(ref, other.path)) {
          included.add(other)
        }
      }
    }
  }
  return files.filter(f => included.has(f))
}
