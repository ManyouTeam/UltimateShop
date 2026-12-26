import { child, isSection, merge, type Section } from './yaml.ts'
import { catalog, stockRoot } from './catalog.ts'
import { languageId } from './i18n.ts'

export function plain(value: string, dictionary?: Section) {
  return localize(value, dictionary)
    .replace(/[&§](?:#[a-f0-9]{6}|[0-9a-fk-orx])|<\/?(?:[a-z][\w:-]*|#[a-f0-9]{6})>/gi, '')
    .trim()
}

export const legacyColors = [
  '#000000',
  '#0000aa',
  '#00aa00',
  '#00aaaa',
  '#aa0000',
  '#aa00aa',
  '#ffaa00',
  '#aaaaaa',
  '#555555',
  '#5555ff',
  '#55ff55',
  '#55ffff',
  '#ff5555',
  '#ff55ff',
  '#ffff55',
  '#ffffff',
]
const tags = [
  'black',
  'dark_blue',
  'dark_green',
  'dark_aqua',
  'dark_red',
  'dark_purple',
  'gold',
  'gray',
  'dark_gray',
  'blue',
  'green',
  'aqua',
  'red',
  'light_purple',
  'yellow',
  'white',
]

export function richText(raw: string) {
  const parts: { text: string; color: string; bold: boolean; italic: boolean }[] = []
  let color = ''
  let bold = false
  let italic = false
  for (const token of localize(raw).split(
    /([&§](?:#[a-f0-9]{6}|[0-9a-fk-or])|<\/?(?:[a-z_]+|#[a-f0-9]{6})>)/gi,
  )) {
    if (!token) {
      continue
    }
    if (!/^(?:[&§](?:#[a-f0-9]{6}|[0-9a-fk-or])|<[^>]+>)$/i.test(token)) {
      parts.push({ text: token, color, bold, italic })
      continue
    }
    const code = token.toLowerCase().replace(/^[&§<]|>$/g, '')
    const index = code.length === 1 ? Number.parseInt(code, 16) : tags.indexOf(code)
    if (legacyColors[index] || code.startsWith('#')) {
      color = legacyColors[index] || code
      if (!token.startsWith('<')) {
        bold = italic = false
      }
    } else if (code === 'l' || code === 'bold') {
      bold = true
    } else if (code === 'o' || code === 'italic') {
      italic = true
    } else if (code === '/italic') {
      italic = false
    } else if (code === '/bold') {
      bold = false
    } else if (code === 'r' || code === 'reset' || code.startsWith('/')) {
      color = ''
      bold = italic = false
    }
  }
  return parts
}

export function lookup(root: unknown, key: string): unknown {
  for (const part of key.split('.')) {
    if (!isSection(root) || !Object.hasOwn(root, part)) return
    root = root[part]
  }
  return root
}

const dictionaries = new Map<string, Section>()
const languagePaths = new Map(
  Object.keys(catalog.stock)
    .filter(path => path.startsWith('languages/'))
    .map(path => [path.slice(10, -4).toLowerCase(), path]),
)

// Match LanguageManager: use the project text, then the player's bundled
// language, then the bundled server language and finally English.
export function gameLanguage(id: string, file?: Section, server = 'en_US') {
  const selected = languagePaths.get(id.replace('-', '_').toLowerCase())
  const fallback = languagePaths.get(server.replace('-', '_').toLowerCase())
  const key = [selected, fallback].join(':')
  if (!dictionaries.has(key)) {
    let base = child(stockRoot('languages/en_US.yml'), 'override-lang')
    for (const path of new Set([fallback, selected])) {
      if (path) {
        base = merge(base, child(stockRoot(path), 'override-lang'))
      }
    }
    dictionaries.set(key, base)
  }
  const stock = dictionaries.get(key)!
  return file ? merge(stock, child(file, 'override-lang')) : stock
}

export function languageValue(key: string, language?: Section) {
  const stock = language ?? gameLanguage(languageId.value)
  return lookup(stock, key) ?? lookup(stock, key.replace(/-name$/, '-shop-name'))
}

export function localize(text: string, language?: Section) {
  return text.replace(/\{lang:([^}]+)\}/g, (all, key: string) => {
    const value = languageValue(key, language)
    return typeof value === 'string' ? value : all
  })
}
