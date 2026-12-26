import { localizedLabels, t } from './i18n.ts'
import { isMap, isNode, isScalar, isSeq, type Document } from 'yaml'
import { isSection, put, renameKey, str, type NodePath, type Section } from './yaml.ts'

export type Key = string | number

export function valueAt(root: unknown, path: NodePath) {
  let node = root
  for (const key of path) {
    if (!node || typeof node !== 'object' || !Object.hasOwn(node, key)) return undefined
    node = (node as Section)[key]
  }
  return node
}

export function members(doc: Document, path: NodePath): Key[] {
  const node = doc.getIn(path, true)
  if (isMap(node)) return node.items.map(pair => String(pair.key))
  if (isSeq(node)) return node.items.map((_, i) => i)
  return []
}

export function nextKey(data: unknown, base = '') {
  if (Array.isArray(data)) return data.length
  let i = 1
  let key = base || String(i)
  while (isSection(data) && Object.hasOwn(data, key)) {
    i++
    key = base ? base + '_' + i : String(i)
  }
  return key
}

export function validateKey(value: unknown, key: string) {
  if (!key.trim() || /[\r\n\0]/.test(key)) {
    throw new Error(t('字段名不能为空或包含换行符。'))
  }
  if (isSection(value) && Object.hasOwn(value, key)) {
    throw new Error(t('此 ID 已存在，请使用其他名称。'))
  }
}

export function append(doc: Document, path: NodePath, key: Key, value: unknown) {
  const node = doc.getIn(path, true)
  if (isSeq(node)) {
    node.flow = false
    node.add(doc.createNode(value))
  } else if (isMap(node)) {
    if (node.has(key)) {
      throw new Error(t('此 ID 已存在。'))
    }
    put(doc, [...path, key], value)
  } else {
    throw new Error(t('找不到可添加字段的配置节。'))
  }
}

export function reorder(doc: Document, path: NodePath, from: number, to: number) {
  const parent = doc.getIn(path, true)
  if (!isSeq(parent) && !isMap(parent)) return
  const entries: unknown[] = parent.items
  if (from < 0 || to < 0 || to >= entries.length || from >= entries.length || to === from) return
  const [item] = entries.splice(from, 1)
  entries.splice(to, 0, item)
}

export function renameField(doc: Document, path: NodePath, key: string) {
  const parent = doc.getIn(path.slice(0, -1), true)
  if (!isMap(parent)) {
    throw new Error(t('该条目不支持重命名。'))
  }
  if (path.at(-1) === key) return
  if (parent.has(key)) {
    throw new Error(t('此 ID 已存在。'))
  }
  renameKey(doc, path, key)
}

export const dataTypes = localizedLabels({
  string: '文字',
  number: '数值',
  boolean: '开关',
  object: '配置节',
  array: '列表',
  null: '空值',
})
export type DataType = keyof typeof dataTypes

export function dataType(value: unknown): DataType {
  if (isSection(value)) return 'object'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number' || typeof value === 'bigint') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  if (value == null) return 'null'
  return 'string'
}

export function converted(type: DataType, input = ''): unknown {
  switch (type) {
    case 'object':
      return {}
    case 'array':
      return []
    case 'null':
      return null
    case 'boolean':
      return input === 'true'
    case 'number':
      if (!input.trim() || !Number.isFinite(Number(input))) {
        throw new Error(t('请输入数值。'))
      }
      return /^-?\d+$/.test(input.trim()) ? BigInt(input) : Number(input)
    default:
      return input
  }
}

const tagWidths: Record<string, number> = { byte: 8, short: 16, int: 32, long: 64 }

export function tagValue(type: string, raw: string) {
  if (type === 'string') return raw
  if (!raw.trim() || !Number.isFinite(Number(raw))) {
    throw new Error(t('请填写有效数值。'))
  }
  if (!Object.hasOwn(tagWidths, type)) return Number(raw)
  const bits = tagWidths[type]
  if (!/^-?\d+$/.test(raw.trim()) || BigInt.asIntN(bits, BigInt(raw)) !== BigInt(raw)) {
    throw new Error(t('{0} 标签的值必须是 {1} 位有符号整数。', type, bits))
  }
  return BigInt(raw)
}

export function replaceValue(doc: Document, path: NodePath, value: unknown) {
  // Preserve comments during a type change, even scalar → map and list → scalar.
  const old = doc.getIn(path, true)
  const comments = isNode(old) ? { comment: old.comment, commentBefore: old.commentBefore } : {}
  put(doc, path, value)
  const next = doc.getIn(path, true)
  if (next && old && old !== next) {
    Object.assign(next, comments)
  }
  if (isScalar(next) && typeof value === 'string' && /^[-+]?\d+(?:\.\d+)?$/.test(value)) {
    next.type = 'QUOTE_SINGLE'
  }
}

export function firstSection(value: unknown) {
  return isSection(value) ? Object.values(value).find(isSection) : undefined
}

export function displayOf(data: unknown): Section | undefined {
  if (!isSection(data)) return
  const display = data['display-item']
  if (isSection(display)) return isSection(display.default) ? display.default : display
  if (str(data.material)) return data
  return firstSection(data.products)
}
