import type { Section } from './yaml.ts'

export type ItemRecord =
  'effect' | 'foodEffect' | 'stew' | 'pattern' | 'tool' | 'image' | 'hook' | 'namespace'

// These are scalar records in ItemFormat, not YAML lists of objects.
export function unpackRecord(value: string, type: ItemRecord) {
  if (type === 'pattern') {
    const split = value.lastIndexOf(':')
    return split < 0
      ? [value, 'WHITE']
      : [value.slice(0, split).trim(), value.slice(split + 1).trim()]
  }
  if (type === 'image' || type === 'hook' || type === 'namespace') {
    const delimiter = type === 'namespace' ? ':' : ';;'
    const index = value.indexOf(delimiter)
    if (index < 0) return [type === 'image' ? 'path' : '', value]
    return [value.slice(0, index), value.slice(index + delimiter.length)]
  }
  const parts = value.split(',').map(s => s.trim())
  if (type === 'tool') {
    return parts.length < 3
      ? [value, '1', 'true']
      : [parts.slice(0, -2).join(', '), ...parts.slice(-2)]
  }
  const defaults = type === 'stew' ? ['', '200'] : ['', '200', '0', 'true', 'true', 'true']
  if (type === 'foodEffect') {
    defaults.push('1')
  }
  return [...parts, ...defaults.slice(parts.length)]
}

export function packRecord(fields: string[], type: ItemRecord) {
  const clean = fields.map(part => part.trim())
  if (type === 'pattern') return clean.join(': ')
  if (type === 'image' || type === 'hook') return clean.join(';;')
  if (type === 'namespace') return clean.join(':')
  return clean.join(', ')
}

export const fireworkEffect = {
  type: 'STAR',
  flicker: true,
  trail: true,
  colors: { base: ['#FF5555'], fade: ['#FFDD55'] },
}

export const consumeEffects: Record<string, Section> = {
  'apply-effect': { probability: 1, effects: ['minecraft:speed, 200, 0, false, true, true'] },
  'play-sound': { sound: 'minecraft:entity.player.levelup' },
  'random-teleport': { diameter: 16 },
  'clear-effect': {},
}
