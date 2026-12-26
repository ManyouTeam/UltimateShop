import { isSeq, type Document } from 'yaml'
import { t } from './i18n.ts'
import { put, type NodePath, type Section } from './yaml.ts'

export const applyKeys = ['start-apply', 'end-apply', 'apply', 'cost'] as const
export type ApplyKey = (typeof applyKeys)[number]
export type ApplyValue = number | number[] | undefined

export function useApplyFields(kind: string, data: Section) {
  if (!['price', 'action', 'condition'].includes(kind)) return false
  // Nonstandard YAML remains accessible via the regular field editor.
  return applyKeys.every(
    key =>
      data[key] == null ||
      (key === 'cost' && kind !== 'price') ||
      (key === 'apply' || key === 'cost'
        ? Array.isArray(data[key]) && data[key].every(n => typeof n !== 'object')
        : typeof data[key] !== 'object'),
  )
}

export function applyValue(key: ApplyKey, raw: string): ApplyValue {
  if (!raw.trim()) return undefined
  const list = key === 'apply' || key === 'cost'
  const tokens = list ? raw.trim().split(/[\s,，;；]+/u) : [raw.trim()]
  if (key === 'cost') {
    if (tokens.some(n => !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(n) || !Number.isFinite(+n))) {
      throw new Error(t('金额列表仅支持数字，请用逗号分隔。'))
    }
  } else if (tokens.some(n => !/^-?\d+$/.test(n) || +n < (list ? 0 : -1) || +n > 2147483647)) {
    throw new Error(
      list ? t('指定交易次数需为非负整数，请用逗号分隔。') : t('交易次数需为整数，-1 表示不限。'),
    )
  }
  return list ? tokens.map(Number) : Number(tokens[0])
}

export function setApply(doc: Document, path: NodePath, key: ApplyKey, next: ApplyValue) {
  const at = [...path, key]
  const node = doc.getIn(at, true)
  if (isSeq(node) && Array.isArray(next)) {
    next.forEach((value, index) => put(doc, [...at, index], value))
    node.items.splice(next.length)
  } else {
    put(doc, at, next)
  }
}
