import { child, isSection, merge, type Section } from './yaml.ts'
import { catalog, stockRoot } from './catalog.ts'
import { languageId } from './i18n.ts'

export function plain(value: string, dictionary?: Section) {
  return localize(value, dictionary)
    .replace(
      /[&§](?:#[a-f0-9]{6}|[0-9a-fk-orx])|<\/?(?:[a-z][\w:-]*|(?:color:|colour:|c:)?#[a-f0-9]{6})>/gi,
      '',
    )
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

export const decorations = [
  { label: '粗体', symbol: 'B', tag: 'bold', code: 'l' },
  { label: '斜体', symbol: 'I', tag: 'italic', code: 'o' },
  { label: '下划线', symbol: 'U', tag: 'underlined', code: 'n' },
  { label: '删除线', symbol: 'S', tag: 'strikethrough', code: 'm' },
] as const

const formatting =
  /§x(?:§[0-9a-f]){6}|[&§](?:#[a-f0-9]{6}|[0-9a-fk-or])|<\/?(?:(?:color|colour|c):)?(?:[a-z_]+|#[a-f0-9]{6})>/gi

function formatCode(token: string) {
  const code = token.toLowerCase()
  if (code.startsWith('§x')) {
    return '#' + code.slice(2).replaceAll('§', '')
  }
  if (code.startsWith('<')) {
    const tag = code
      .slice(1, -1)
      .replace(/^\//, '')
      .replace(/^(?:color|colour|c):/, '')
    if (tag === 'b') {
      return 'bold'
    }
    if (tag === 'i' || tag === 'em') {
      return 'italic'
    }
    if (tag === 'u') {
      return 'underlined'
    }
    if (tag === 'st') {
      return 'strikethrough'
    }
    return tag
  }
  const key = code.slice(1)
  if (key === 'r') {
    return 'reset'
  }
  return tags[Number.parseInt(key, 16)] ?? decorations.find(d => d.code === key)?.tag ?? key
}

function colorOf(code: string) {
  return code.startsWith('#') ? code : legacyColors[tags.indexOf(code)]
}

// Only edit the leading formats. Keep placeholders and any later coloured spans verbatim.
export function nameFormats(text: string) {
  const prefix = new Map<string, { index: number; token: string }>()
  let start = 0
  let afterReset = 0
  for (const match of text.matchAll(formatting)) {
    if (match.index !== start || match[0].startsWith('</')) {
      break
    }
    const code = formatCode(match[0])
    const item = { index: start, token: match[0] }
    if (code === 'reset') {
      prefix.clear()
      afterReset = start + match[0].length
    } else if (colorOf(code)) {
      prefix.set('color', item)
    } else if (decorations.some(d => d.tag === code)) {
      prefix.set(code, item)
    } else {
      break
    }
    start += match[0].length
  }

  function replace(key: string, token: string) {
    const current = prefix.get(key)
    if (!current) {
      if (!token) {
        return text
      }
      const offset = key === 'color' ? afterReset : start
      return text.slice(0, offset) + token + text.slice(offset)
    }
    const old = current.token
    let rest = text.slice(current.index + old.length)
    if (old.startsWith('<')) {
      const closing = '</' + old.slice(1).split(/[:>]/)[0].toLowerCase() + '>'
      const end = rest.toLowerCase().indexOf(closing)
      if (end >= 0) {
        const close = token.startsWith('<') ? '</' + token.slice(1) : ''
        rest = rest.slice(0, end) + close + rest.slice(end + closing.length)
      }
    }
    return text.slice(0, current.index) + token + rest
  }

  const color = prefix.get('color')
  return { prefix, color: color && colorOf(formatCode(color.token)), replace }
}

export function richText(raw: string) {
  const initial = { color: '', bold: false, italic: false, underlined: false, strikethrough: false }
  let style = initial
  const stack: { code: string; style: typeof initial }[] = []
  const parts: (typeof initial & { text: string })[] = []
  const text = localize(raw)
  let start = 0
  for (const match of text.matchAll(formatting)) {
    const token = match[0]
    if (match.index > start) {
      parts.push({ text: text.slice(start, match.index), ...style })
    }
    start = match.index + token.length
    const code = formatCode(token)
    if (token.startsWith('</')) {
      const index = stack.findLastIndex(item => item.code === code)
      if (index >= 0) {
        style = stack[index].style
        stack.length = index
      }
    } else if (code === 'reset') {
      style = initial
      stack.length = 0
    } else {
      const color = colorOf(code)
      const decoration = decorations.find(d => d.tag === code)
      if (!color && !decoration) {
        continue
      }
      if (token.startsWith('<')) {
        const tag = token.toLowerCase().match(/^<(color|colour|c):/)
        stack.push({ code: tag ? tag[1] : code, style })
      }
      if (color) {
        style = { ...(token.startsWith('<') ? style : initial), color }
      } else if (decoration) {
        style = { ...style, [decoration.tag]: true }
      }
    }
  }
  if (start < text.length) {
    parts.push({ text: text.slice(start), ...style })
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
