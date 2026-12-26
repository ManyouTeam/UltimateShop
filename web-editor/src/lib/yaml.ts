import { t } from './i18n.ts'
import { Document, isMap, isScalar, parseDocument, type YAMLMap } from 'yaml'

export type Section = Record<string, unknown>
export type Path = string[]
export type NodePath = Array<string | number>

export function isSection(value: unknown): value is Section {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function section(value: unknown): Section {
  return isSection(value) ? value : {}
}

export function child(value: unknown, key: string) {
  const root = section(value)
  return Object.hasOwn(root, key) ? section(root[key]) : {}
}

export function str(value: unknown, fallback = '') {
  return value == null || typeof value === 'object' ? fallback : String(value)
}

// Bukkit reads configuration keys as strings. Keep their YAML order, even for
// numeric ids (JS Object.keys would put 10 after 2 regardless of the file).
export function keys(doc: Document, path: NodePath) {
  const node = doc.getIn(path, true)
  return isMap(node) ? node.items.map(pair => String(pair.key)) : []
}

export class YamlInputError extends Error {
  readonly offset: number
  constructor(message: string, offset: number) {
    super(message)
    this.offset = offset
  }
}

export function parse(source: string) {
  const doc = parseDocument(source, { stringKeys: true, intAsBigInt: true, compat: 'yaml-1.1' })
  if (doc.errors.length) {
    const issue = doc.errors[0]
    const at = issue.linePos?.[0]
    const reasons: Record<string, string> = {
      DUPLICATE_KEY: t('同一层出现重复的键'),
      BAD_INDENT: t('请检查缩进'),
      TAB_AS_INDENT: t('请用空格代替制表符缩进'),
      MISSING_CHAR: t('缺少引号或结束符'),
      MULTIPLE_DOCS: t('每个配置文件只能有一份 YAML 文档'),
    }
    const where = at ? t('第 {0} 行，第 {1} 列：', at.line, at.col) : ''
    throw new YamlInputError(
      where + (reasons[issue.code] ?? t('YAML 语法错误')) + '\n' + issue.message,
      issue.pos[0],
    )
  }
  return readDocument(doc as Document)
}

export function readDocument(doc: Document) {
  if (!isMap(doc.contents)) {
    throw new Error(t('配置文件的根节点应为键值对。'))
  }
  const root: Section = doc.toJS({ maxAliasCount: 80 })
  return { doc, root }
}

export type Parsed = ReturnType<typeof parse>

export function serialize(doc: Document) {
  return doc.toString({ lineWidth: 0, singleQuote: true })
}

export function createYaml(data: Section) {
  return serialize(new Document(data, { compat: 'yaml-1.1' }))
}

// Change the original document, not a reconstructed subset of known fields.
// Reuse scalar nodes to keep their style and comments. undefined means remove.
export function put(doc: Document, path: NodePath, value: unknown) {
  if (value === undefined) {
    if (doc.hasIn(path)) {
      doc.deleteIn(path)
    }
    return
  }
  const current = doc.getIn(path, true)
  if (isScalar(current) && typeof value !== 'object') {
    current.value = value
    if (typeof value !== 'string') {
      current.type = 'PLAIN'
    }
  } else {
    const parent = doc.getIn(path.slice(0, -1), true)
    if (isMap(parent) && !parent.items.length) {
      parent.flow = false
    }
    doc.setIn(path, doc.createNode(value))
  }
}

export function renameKey(doc: Document, path: NodePath, newKey: string) {
  const map = doc.getIn(path.slice(0, -1), true)
  if (!isMap(map)) {
    throw new Error(t('未找到原配置。'))
  }
  const pair = map.items.find(item => String(item.key) === path.at(-1))
  if (!pair || !isScalar(pair.key)) {
    throw new Error(t('未找到原配置。'))
  }
  pair.key.value = newKey
}

export function moveKey(map: YAMLMap, from: number, to: number) {
  if (from === to) return
  const [pair] = map.items.splice(from, 1)
  map.items.splice(to, 0, pair)
}

export function numberOrExpression(value: string, original?: unknown) {
  const text = value.trim()
  if (typeof original === 'string' || !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return text
  if (/^-?\d+$/.test(text)) return BigInt(text)
  return Number(text)
}

export function merge(base: Section, overrides: Section) {
  const result = { ...base }
  for (const [key, value] of Object.entries(overrides)) {
    Object.defineProperty(result, key, {
      value: isSection(value) ? merge(child(base, key), value) : value,
      enumerable: true,
      writable: true,
      configurable: true,
    })
  }
  return result
}
