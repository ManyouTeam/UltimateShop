import { catalog } from './catalog.ts'
import { companion, type ConfigFile } from './files.ts'
import { languageId } from './i18n.ts'
import { unpackRecord } from './itemRecords.ts'
import { isVanilla, materialName } from './materials.ts'
import { localize } from './text.ts'
import { child, isSection, merge, section, str, type Section } from './yaml.ts'

// Tooltip order and modifier formatting adapted from Misode's ItemTooltip;
// potion effects from deepslate (see src/assets/misode-LICENSE.txt).
type Registry = typeof catalog.vanilla
type Effect = [id: string, ticks: number, amplifier: number]
const potions: Record<string, [effect: string, normal: number, long?: number, strong?: number]> = {
  night_vision: ['night_vision', 3600, 9600],
  invisibility: ['invisibility', 3600, 9600],
  leaping: ['jump_boost', 3600, 9600, 1800],
  fire_resistance: ['fire_resistance', 3600, 9600],
  swiftness: ['speed', 3600, 9600, 1800],
  slowness: ['slowness', 1800, 4800, 400],
  turtle_master: ['slowness', 400, 800, 400],
  water_breathing: ['water_breathing', 3600, 9600],
  healing: ['instant_health', 1, 0, 1],
  harming: ['instant_damage', 1, 0, 1],
  poison: ['poison', 900, 1800, 432],
  regeneration: ['regeneration', 900, 1800, 450],
  strength: ['strength', 3600, 9600, 1800],
  weakness: ['weakness', 1800, 4800],
  luck: ['luck', 6000],
  slow_falling: ['slow_falling', 1800, 4800],
  wind_charged: ['wind_charged', 3600],
  weaving: ['weaving', 3600],
  oozing: ['oozing', 3600],
  infested: ['infested', 3600],
}
const harmful = new Set([
  'slowness',
  'mining_fatigue',
  'instant_damage',
  'nausea',
  'blindness',
  'hunger',
  'weakness',
  'poison',
  'wither',
  'levitation',
  'unluck',
  'darkness',
])
const effectModifiers: Record<string, [attribute: string, value: number, percentage: boolean]> = {
  speed: ['movement_speed', 20, true],
  slowness: ['movement_speed', -15, true],
  strength: ['attack_damage', 3, false],
  weakness: ['attack_damage', -4, false],
  haste: ['attack_speed', 10, true],
  mining_fatigue: ['attack_speed', -10, true],
  health_boost: ['max_health', 4, false],
  luck: ['luck', 1, false],
  unluck: ['luck', -1, false],
}

function identifier(value: unknown) {
  return str(value)
    .trim()
    .toLowerCase()
    .replace(/^minecraft:/, '')
}

function translate(template: string, ...args: (number | string)[]) {
  let next = 0
  return template.replace(/%%|%(?:(\d+)\$)?s/g, (token, position) =>
    token === '%%' ? '%' : String(args[position ? Number(position) - 1 : next++]),
  )
}

// The floating tooltip ignores pointer events so moving over it cannot change the slot.
export function scrollTooltip(event: WheelEvent, box?: HTMLElement) {
  if (!box || box.scrollHeight <= box.clientHeight) {
    return
  }
  const previous = box.scrollTop
  box.scrollTop += event.deltaY * (event.deltaMode === 1 ? 20 : 1)
  if (box.scrollTop !== previous) {
    event.preventDefault()
  }
}

function potionLines(potion: Section, base: string, scale: number, names: Registry) {
  const id = base.replace(/^(long|strong)_/, '')
  const strong = base.startsWith('strong_')
  const effects: Effect[] = []
  if (Object.hasOwn(potions, id)) {
    const [effect, normal, extended, upgraded] = potions[id]
    const ticks = strong ? upgraded : base.startsWith('long_') ? extended : normal
    if (ticks && id === 'turtle_master') {
      effects.push(['slowness', ticks, strong ? 5 : 3], ['resistance', ticks, strong ? 3 : 2])
    } else if (ticks) {
      effects.push([effect, ticks, strong ? (id === 'slowness' ? 3 : 1) : 0])
    }
  }
  if (Array.isArray(potion.effects)) {
    for (const row of potion.effects) {
      const [key, duration, level] = unpackRecord(str(row), 'effect')
      const effect = identifier(key)
      if (
        Object.hasOwn(names.effect, effect) &&
        Number.isInteger(+duration) &&
        Number.isInteger(+level)
      ) {
        effects.push([effect, +duration, +level])
      }
    }
  }
  const lang = names.tooltip
  const lines: string[] = []
  const bonuses: string[] = []
  for (const [effect, ticks, amp] of effects) {
    let label = names.effect[effect]
    if (amp > 0) {
      label = translate(
        lang['potion.withAmplifier'],
        label,
        lang['potion.potency.' + amp] ?? amp + 1,
      )
    }
    if (ticks === -1 || ticks >= 20) {
      const seconds = Math.floor((ticks * scale) / 20)
      const duration =
        ticks === -1
          ? lang['effect.duration.infinite']
          : Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
      label = translate(lang['potion.withDuration'], label, duration)
    }
    lines.push((harmful.has(effect) ? '&c' : '&9') + label)
    const modifier = effectModifiers[effect]
    if (modifier) {
      const [type, amount, percent] = modifier
      const key = 'attribute.modifier.' + (amount < 0 ? 'take.' : 'plus.') + (percent ? 1 : 0)
      bonuses.push(
        (amount < 0 ? '&c' : '&9') +
          translate(lang[key], Math.abs(amount) * (amp + 1), names.attribute[type]),
      )
    }
  }
  if (bonuses.length) {
    lines.push('', '&5' + lang['potion.whenDrank'], ...bonuses)
  }
  return lines.length ? lines : ['&7' + lang['effect.none']]
}

function attributeLines(raw: unknown, component: boolean, names: Registry) {
  const modifiers: Section[] = Array.isArray(raw)
    ? raw.filter(isSection)
    : Object.entries(section(raw)).map(([type, fields]) => ({ ...section(fields), type }))
  const groups = new Map<string, string[]>()
  for (const modifier of modifiers) {
    const mode = component ? str(modifier['display-mode']).toUpperCase() : 'RESET'
    const type = identifier(modifier.type).replace(/^generic[._]/, '')
    if (!Object.hasOwn(names.attribute, type)) {
      continue
    }
    const slot = identifier(modifier.slot) || 'any'
    let line = ''
    if (mode === 'OVERRIDE' || mode === 'TEXT') {
      line = str(modifier['display-text'])
    } else if (mode === 'RESET' || mode === 'DEFAULT') {
      const op = identifier(modifier.operation)
      const operation = ['add_scalar', 'add_multiplied_base'].includes(op)
        ? 1
        : ['multiply_scalar_1', 'add_multiplied_total'].includes(op)
          ? 2
          : 0
      const id = identifier(modifier.name)
      const base = id === 'base_attack_damage' ? 1 : id === 'base_attack_speed' ? 4 : 0
      const amount =
        (Number(str(modifier.amount)) + base) *
        (operation ? 100 : type === 'knockback_resistance' ? 10 : 1)
      if (!Number.isFinite(amount) || (!base && !amount)) {
        continue
      }
      const sign = base ? 'equals' : amount > 0 ? 'plus' : 'take'
      const negative = ['burning_time', 'fall_damage_multiplier'].includes(type)
      const color = base
        ? '&2'
        : ['gravity', 'scale'].includes(type)
          ? '&7'
          : amount < 0 !== negative
            ? '&c'
            : '&9'
      const value = Number((base ? amount : Math.abs(amount)).toFixed(2))
      line =
        color +
        ' ' +
        translate(
          names.tooltip['attribute.modifier.' + sign + '.' + operation],
          value,
          names.attribute[type],
        )
    }
    if (!line) {
      continue
    }
    const group = groups.get(slot) ?? []
    group.push(line)
    groups.set(slot, group)
  }
  const lines: string[] = []
  for (const slot of [
    'any',
    'mainhand',
    'offhand',
    'hand',
    'feet',
    'legs',
    'chest',
    'head',
    'armor',
    'body',
    'saddle',
  ]) {
    const group = groups.get(slot)
    if (group) {
      lines.push('', '&7' + names.tooltip['item.modifiers.' + slot], ...group)
    }
  }
  return lines
}

export function resolveItem(item: Section, files: ConfigFile[]) {
  const key = str(item.material)
  if (!key || isVanilla(identifier(key))) {
    return item
  }
  const saved = companion(files, 'items/' + key + '.yml')
  if (!saved) {
    return item
  }
  return { ...merge(saved, item), material: saved.material ?? child(saved, 'item').type }
}

export function itemTooltip(
  item: Section,
  options: {
    language?: string
    dictionary?: Section
    fallback?: string
    lore?: string[]
    advanced?: boolean
    version?: string
  } = {},
) {
  const { language = languageId.value, dictionary, advanced, version } = options
  const component = child(item, 'component')
  const visual = { ...item, ...component }
  const hidden = component['hide-tooltip']
  // Paper's TooltipDisplayCodec replaces the entire component when a list is supplied.
  const overrides = Array.isArray(hidden) && hidden.length > 0
  if (!overrides && item['hide-tool-tip'] === true) {
    return
  }
  const flags = new Set(
    overrides
      ? hidden.map(identifier)
      : Array.isArray(item.flags)
        ? item.flags.map(identifier)
        : [],
  )
  const visible = (key: string, flag: string) => !flags.has(overrides ? key : flag)
  const names = catalog.registry[language] ?? catalog.registry.en_US
  const lang = names.tooltip
  const id = identifier(item.material ?? child(item, 'item').type ?? item.item)
  const defaults = catalog.itemDefaults[id]
  const lines: string[] = []
  let title = options.fallback ?? materialName(id, language)
  if (
    ['potion', 'splash_potion', 'lingering_potion', 'tipped_arrow'].includes(id) ||
    isSection(component.potion)
  ) {
    const potion = isSection(component.potion) ? component.potion : item
    const base = identifier(potion['base-effect']).split(',')[0].trim() || 'empty'
    const variant = base.replace(/^(strong|long)_/, '')
    const label =
      id === 'potion' ? names.potion[variant] : lang['item.minecraft.' + id + '.effect.' + variant]
    if (typeof label === 'string' && label) {
      title = label
    }
    if (visible('potion_contents', 'hide_additional_tooltip')) {
      const scale = Number(str(component['potion-duration-scale']))
      lines.push(...potionLines(potion, base, scale > 0 ? scale : (defaults?.scale ?? 1), names))
    }
  }
  const trim = child(visual, 'trim')
  const pattern = names.trim_pattern[identifier(trim.pattern)]
  const metal = identifier(trim.material)
  if (pattern && names.trim_material[metal] && visible('trim', 'hide_armor_trim')) {
    const color = '&' + catalog.trimColors[metal] + ' '
    lines.push(
      '&7' + lang['item.minecraft.smithing_template.upgrade'],
      color + pattern,
      color + names.trim_material[metal],
    )
  }
  let enchanted = false
  for (const key of ['stored-enchants', 'enchants']) {
    const stored = key === 'stored-enchants'
    const levels = new Map(
      Object.entries(child(visual, key)).map(([k, value]) => [identifier(k), Number(str(value))]),
    )
    if (!levels.size) {
      continue
    }
    for (const { id, max, curse } of catalog.enchantments) {
      const level = levels.get(id)
      if (!level || !Number.isInteger(level) || level < 1) {
        continue
      }
      if (!stored) {
        enchanted = true
      }
      if (
        !visible(
          stored ? 'stored_enchantments' : 'enchantments',
          stored ? 'hide_stored_enchants' : 'hide_enchants',
        )
      ) {
        continue
      }
      const numeral =
        level === 1 && max === 1 ? '' : ' ' + (lang['enchantment.level.' + level] ?? level)
      lines.push((curse ? '&c' : '&7') + names.enchantment[id] + numeral)
    }
  }
  const dye =
    component['leather-color'] ??
    (id.startsWith('leather_') || id === 'wolf_armor' ? item.color : undefined)
  if (dye != null && visible('dyed_color', 'hide_dye')) {
    const raw = str(dye)
    const rgb = raw.includes(',')
      ? raw.split(',').reduce((v, c) => v * 256 + Number(c), 0)
      : Number(raw.replace(/^#/, '0x'))
    const hex = '#' + rgb.toString(16).toUpperCase().padStart(6, '0')
    lines.push(
      advanced && Number.isInteger(rgb)
        ? '&7' + translate(lang['item.color'], hex)
        : '&7&o' + lang['item.dyed'],
    )
  }
  if (!overrides || !flags.has('lore')) {
    lines.push(
      ...(options.lore ??
        (Array.isArray(visual.lore) ? visual.lore.map(s => localize(str(s), dictionary)) : [])),
    )
  }
  if (visible('attribute_modifiers', 'hide_attributes')) {
    const custom = Array.isArray(item.attributes)
      ? item.attributes.length
      : Object.keys(section(item.attributes)).length
    const modifiers = component.attributes ?? (custom ? item.attributes : defaults?.attributes)
    lines.push(
      ...attributeLines(modifiers, component.attributes != null && version !== '1.21.5', names),
    )
  }
  if (visual.unbreakable === true && visible('unbreakable', 'hide_unbreakable')) {
    lines.push('&9' + lang['item.unbreakable'])
  }
  if (advanced) {
    const max = Number(str(visual['max-damage'])) || defaults?.durability
    const damage = Number(str(visual.damage))
    if (max && damage > 0 && visual.unbreakable !== true && (!overrides || !flags.has('damage'))) {
      lines.push('&f' + translate(lang['item.durability'], Math.max(0, max - damage), max))
    }
    if (isVanilla(id)) {
      lines.push('&8minecraft:' + id)
    }
  }
  const rarity = identifier(visual.rarity) || defaults?.rarity || 'common'
  const color =
    rarity === 'epic' || (rarity === 'rare' && enchanted)
      ? '&d'
      : rarity === 'rare' || enchanted
        ? '&b'
        : rarity === 'uncommon'
          ? '&e'
          : ''
  const name =
    str(visual['item-name'] ?? visual.name ?? visual.display ?? visual['display-name']) || title
  return { name: color + localize(name, dictionary), lines }
}
