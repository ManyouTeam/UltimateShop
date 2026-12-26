import { t } from './i18n.ts'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { child, parse, str, type Section } from './yaml.ts'
import { plain } from './text.ts'
import { isVanilla, material, type Material } from './materials.ts'

export interface ConfigFile {
  path: string
  source: string
  icon?: string
  example?: boolean
}

export type Templates = Record<string, Section>

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)
export const fileId = (path: string) =>
  path
    .split('/')
    .at(-1)!
    .replace(/\.ya?ml$/i, '')
export const isShop = (path: string) => path.startsWith('shops/')
export const isMenu = (path: string) => path.startsWith('menus/')
export const isVisual = (path: string) => isShop(path) || isMenu(path)

// Keep untouched starter shops out of real server bundles.
export function projectFiles(files: ConfigFile[]) {
  const userFiles = files.filter(f => !f.example)
  return userFiles.length ? userFiles : files
}

const savedCache = new WeakMap<ConfigFile, Material>()

export function savedItems(files: ConfigFile[]) {
  const result = new Map<string, Material>()
  for (const file of files) {
    if (!file.path.startsWith('items/')) {
      continue
    }
    const id = fileId(file.path)
    if (isVanilla(id)) {
      continue
    }
    let item = savedCache.get(file)
    if (!item) {
      const config = companion(files, file.path)
      if (!config) {
        continue
      }
      const display = str(config.name ?? child(config, 'component').name)
      const base = str(config.material ?? child(config, 'item').type)
      item = {
        id,
        get name() {
          return plain(display) || id
        },
        icon: material(base, str(config.skull)).icon,
        category: '自定义',
      }
      savedCache.set(file, item)
    }
    // The plugin's saved item maps use the original, case-sensitive file id.
    result.set(id, item)
  }
  return result
}

export function fileName(file: ConfigFile, root: Section, dictionary?: Section) {
  if (isShop(file.path)) {
    return plain(str(child(root, 'settings')['shop-name']), dictionary) || fileId(file.path)
  }
  if (isMenu(file.path)) {
    return (
      plain(str(root.title), dictionary).replace('{shop-name}', fileId(file.path)) ||
      fileId(file.path)
    )
  }
  return file.path.split('/').at(-1)!
}

export function templateFor(root: Section, files: ConfigFile[], builtIn: Templates) {
  const id = str(child(root, 'settings').menu)
  if (!id) return
  const path = 'menus/shop_menu_templates/' + id + '.yml'
  const custom = files.find(file => file.path === path)
  if (custom) return parse(custom.source).root
  if (Object.hasOwn(builtIn, id)) return builtIn[id]
}

// Companion files can be absent when opening just one shop, or temporarily
// invalid in the source editor. Keep the original reference editable.
const roots = new WeakMap<ConfigFile, Section | undefined>()

export function rootOf(file: ConfigFile) {
  if (!roots.has(file)) {
    try {
      roots.set(file, parse(file.source).root)
    } catch {
      roots.set(file, undefined)
    }
  }
  return roots.get(file)
}

export function companion(files: ConfigFile[], path: string): Section | undefined {
  const file =
    files.find(f => f.path === path) ??
    (path === 'config.yml' ? files.find(f => f.path.toLowerCase() === path) : undefined)
  return file && rootOf(file)
}

export function safeFileId(id: string) {
  return /^[\p{L}\p{N}_-]{1,80}$/u.test(id) && !/^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(id)
}

const folders = [
  'shops',
  'menus',
  'languages',
  'items',
  'placeholders',
  'sell_chests',
  'sell_sticks',
  'shared_prices',
  'shared_use_times',
  'ui',
]
const menuFolders = [
  'common_menus',
  'shop_menu_templates',
  'buy_more_menus',
  'favourite_menus',
  'search_menus',
  'item_sell_menus',
]
const placeholderFolders = [
  'conditional_placeholders',
  'custom_placeholders',
  'random_placeholders',
]
const maxBytes = 8 * 1024 * 1024
const maxFiles = 256

function menuFolder(root: Section) {
  switch (root['menu-type']) {
    case 'search':
      return 'search_menus'
    case 'favourite':
      return 'favourite_menus'
    case 'item-sell':
      return 'item_sell_menus'
  }
  if (root['amount-items'] || root['confirm-items']) return 'buy_more_menus'
  if (root['shop-items'] || str(root.title).includes('{shop-name}')) return 'shop_menu_templates'
  return 'common_menus'
}

function standalonePath(base: string, source: string) {
  let root: Section
  try {
    root = parse(source).root
  } catch {
    // A language with duplicate messages still belongs in languages/ when it
    // is explicitly included for repair.
    return /^override-lang:/m.test(source) ? 'languages/' + base : base
  }
  if (root['override-lang']) return 'languages/' + base
  if (child(root, 'layout').canvas && root.theme) return 'ui/' + base
  if (root.layout) return 'menus/' + menuFolder(root) + '/' + base
  if ((root.items && base !== 'config.yml') || child(root, 'settings')['shop-name']) {
    return 'shops/' + base
  }
  if (root['buy-limits'] || root['sell-limits'] || root.limits) return 'shared_use_times/' + base
  if (root['economy-plugin'] || root['economy-type'] || (root.placeholder && root.amount != null)) {
    return 'shared_prices/' + base
  }
  if (root['display-item'] && root['usage-times'] != null) {
    return (root.holograms || root['y-offset'] != null ? 'sell_chests/' : 'sell_sticks/') + base
  }
  if (root.material || (root.item && Object.keys(root).length === 1)) return 'items/' + base
  if (root.elements && root['reset-mode']) return 'placeholders/random_placeholders/' + base
  if (root.type && root['default-value'] != null) return 'placeholders/custom_placeholders/' + base
  if (root.mode && root.value && root.conditions) {
    return 'placeholders/conditional_placeholders/' + base
  }
  return base
}

// Infer paths only for standalone files. A folder or ZIP import retains the
// plugin-relative layout, including templates and companion configurations.
export function importYaml(name: string, source: string): ConfigFile {
  const parts = name.replaceAll('\\', '/').split('/')
  if (parts.some(p => !p || p === '..' || p === '.' || /[<>:"|?*\u0000-\u001f]/.test(p))) {
    throw new Error(t('文件路径无效：{0}', name))
  }
  const base = parts.pop()!.replace(/\.ya?ml$/i, '') + '.yml'
  if (base === '.yml') {
    throw new Error(t('请填写文件名。'))
  }
  let path: string
  const at = parts.findIndex(p => folders.includes(p))
  if (at >= 0) {
    path = [...parts.slice(at), base].join('/')
  } else if (menuFolders.includes(parts.at(-1) ?? '')) {
    path = 'menus/' + parts.at(-1) + '/' + base
  } else if (placeholderFolders.includes(parts.at(-1) ?? '')) {
    path = 'placeholders/' + parts.at(-1) + '/' + base
  } else {
    path = standalonePath(base, source)
  }
  return { path, source }
}

export async function readFiles(inputs: File[]) {
  const files: ConfigFile[] = []
  let total = 0
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  const paths = new Set<string>()
  const checkSize = (size: number) => {
    total += size
    if (total > maxBytes) {
      throw new Error(t('YAML 总大小不能超过 8 MB。'))
    }
  }

  function include(name: string, data: Uint8Array) {
    if (paths.size >= maxFiles) {
      throw new Error(t('一次最多导入 256 个文件。'))
    }
    try {
      const file = importYaml(name, decoder.decode(data))
      const key = file.path.toLowerCase()
      if (paths.has(key)) {
        throw new Error(t('文件路径重复：{0}', file.path))
      }
      paths.add(key)
      files.push(file)
    } catch (error) {
      throw new Error(name + '：' + messageOf(error))
    }
  }

  for (const input of inputs) {
    if (/\.zip$/i.test(input.name)) {
      if (input.size > maxBytes) {
        throw new Error(t('ZIP 大小不能超过 8 MB。'))
      }
      let count = 0
      const entries = unzipSync(new Uint8Array(await input.arrayBuffer()), {
        filter(entry) {
          if (!/\.ya?ml$/i.test(entry.name) || entry.name.includes('__MACOSX/')) return false
          if (++count + files.length > maxFiles) {
            throw new Error(t('一次最多导入 256 个文件。'))
          }
          checkSize(entry.originalSize)
          return true
        },
      })
      for (const [name, data] of Object.entries(entries)) {
        include(name, data)
      }
    } else if (/\.ya?ml$/i.test(input.name)) {
      checkSize(input.size)
      include(input.webkitRelativePath || input.name, new Uint8Array(await input.arrayBuffer()))
    }
  }
  if (!files.length) {
    throw new Error(t('未找到 .yml 或 .yaml 配置文件。'))
  }
  return files.sort((a, b) => Number(isShop(b.path)) - Number(isShop(a.path)))
}

export function pack(files: ConfigFile[]) {
  return zipSync(Object.fromEntries(files.map(f => [f.path, strToU8(f.source)])))
}

export function download(name: string, data: Uint8Array | string) {
  const url = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : new Uint8Array(data)], {
      type: name.endsWith('.zip') ? 'application/zip' : 'application/yaml;charset=utf-8',
    }),
  )
  const link = document.createElement('a')
  link.download = name
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
