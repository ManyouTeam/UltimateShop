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

export function applyValue(key: ApplyKey, raw: string, count?: number): ApplyValue {
  if (!raw.trim()) return undefined
  const list = key === 'apply' || key === 'cost'
  const tokens = list ? raw.trim().split(/\s*[,，;；]\s*|\s+/u) : [raw.trim()]
  if (key === 'cost') {
    if (count !== undefined && tokens.length > count) {
      throw new Error(t('金额个数不能超过指定交易次数的个数。'))
    }
    return tokens.map(n => {
      if (!n) {
        return -1
      }
      if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(n) || !Number.isFinite(+n) || (+n < 0 && +n !== -1)) {
        throw new Error(t('金额只能填写非负数或 -1，请用逗号分隔。'))
      }
      return Number(n)
    })
  } else if (tokens.some(n => !/^-?\d+$/.test(n) || +n < (list ? 0 : -1) || +n > 2147483647)) {
    throw new Error(
      list ? t('指定交易次数需为非负整数，请用逗号分隔。') : t('交易次数需为整数，-1 表示不限。'),
    )
  }
  return list ? tokens.map(Number) : Number(tokens[0])
}

export function setApply(
  doc: Document,
  path: NodePath,
  key: ApplyKey,
  next: ApplyValue,
  price = true,
) {
  const at = [...path, key]
  const node = doc.getIn(at, true)
  if (price && key === 'apply') {
    const costPath = [...path, 'cost']
    const costs = doc.getIn(costPath, true)
    if (!Array.isArray(next) || !next.length) {
      put(doc, costPath, undefined)
    } else if (isSeq(costs) && isSeq(node) && next.length < node.items.length) {
      // Deleting a count in the middle must also remove its own amount.
      const indices = new Set<number>()
      for (let index = 0; index < node.items.length && indices.size < next.length; index++) {
        if (Number(node.get(index)) === next[indices.size]) {
          indices.add(index)
        }
      }
      if (indices.size === next.length) {
        costs.items = costs.items.filter((_, index) => indices.has(index))
        if (!costs.items.length) {
          put(doc, costPath, undefined)
        }
      } else {
        costs.items.splice(next.length)
      }
    }
  }
  if (isSeq(node) && Array.isArray(next)) {
    next.forEach((value, index) => put(doc, [...at, index], value))
    node.items.splice(next.length)
  } else {
    put(doc, at, next)
  }
}
