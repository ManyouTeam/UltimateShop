import { catalog, clickTypes, stockRoot } from './catalog.ts'
import { price, type Direction } from './prices.ts'
import { companion, type ConfigFile } from './files.ts'
import type { Entry, Inventory, Presentation, Slot } from './inventory.ts'
import { isVanilla, material } from './materials.ts'
import { languageValue, localize, lookup, plain } from './text.ts'
import { itemTooltip, resolveItem } from './tooltip.ts'
import { child, isSection, str, type Section } from './yaml.ts'

export function rendererOption(
  menu: Section,
  config: Section,
  renderer: 'bedrock' | 'dialog',
  key: string,
) {
  const path = renderer + '.' + key
  return (
    lookup(menu, path) ??
    lookup(config, 'menu.' + path) ??
    lookup(stockRoot('config.yml'), 'menu.' + path)
  )
}

export function rendererText(
  menu: Section,
  config: Section,
  renderer: 'bedrock' | 'dialog',
  key: string,
  dictionary?: Section,
) {
  const value = str(rendererOption(menu, config, renderer, key))
  return localize(
    value === '{lang}' ? '{lang:menu.' + renderer + '.' + key + '}' : value,
    dictionary,
  )
}

// ObjectDisplayPlaceholder treats matching placeholder strings as one total.
// Keep decimal arithmetic exact, without evaluating server-side expressions.
function totalPrice(amounts: string[], units: number) {
  if (!amounts.every(amount => /^-?\d+(?:\.\d+)?$/.test(amount))) {
    const expression = amounts.join(' + ')
    return units === 1 ? expression : '(' + expression + ') × ' + units
  }
  const parts = amounts.map(amount => amount.split('.'))
  const precision = Math.max(...parts.map(([, fraction]) => fraction?.length ?? 0))
  const sum = parts.reduce(
    (value, [whole, fraction = '']) => value + BigInt(whole + fraction.padEnd(precision, '0')),
    0n,
  )
  const total = sum * BigInt(units)
  if (!precision) return String(total)
  const sign = total < 0n ? '-' : ''
  const digits = String(total < 0n ? -total : total).padStart(precision + 1, '0')
  const decimals = digits.slice(-precision).replace(/0+$/, '')
  return sign + digits.slice(0, -precision) + (decimals ? '.' + decimals : '')
}

function configText(config: Section, path: string, dictionary?: Section) {
  const value = lookup(config, path) ?? lookup(stockRoot('config.yml'), path)
  return localize(value === '{lang}' ? '{lang:' + path + '}' : str(value), dictionary)
}

function priceDisplay(
  entry: Entry,
  dir: Direction,
  board: Inventory,
  files: ConfigFile[],
  config: Section,
  dictionary: Section | undefined,
  units: number,
) {
  const group = price(entry, dir, board.general)
  const mode = str(entry.config['price-mode'] ?? board.general['price-mode'], 'ANY').toUpperCase()
  const any = mode === 'ANY' || mode === 'CLASSIC_ANY'
  const separatorKey = 'placeholder.price.split-symbol-' + (any ? 'any' : 'all')
  const separate = lookup(config, separatorKey) === ';;'
  const groups = new Map<string, { template: string; display: string; amounts: string[] }>()

  // Without a live player, assume the first candidate in ANY mode qualifies.
  const candidates = any ? group.list.slice(0, 1) : group.list
  for (const { rule, shared, key } of candidates) {
    const path = 'shared_prices/' + shared + '.yml'
    const defaults = shared
      ? (companion(files, path) ?? (Object.hasOwn(catalog.stock, path) ? stockRoot(path) : {}))
      : {}
    const value = { ...defaults, ...rule }
    const template = str(
      value.placeholder,
      configText(config, 'placeholder.price.unknown', dictionary),
    )
    const identity = value.placeholder == null ? 'rule:' + key : 'placeholder:' + template
    const display =
      str(value['economy-plugin'] ?? value['economy-type'] ?? value.name ?? value['hook-item']) ||
      (value.material ? material(str(value.material)).name : '')
    const current = groups.get(identity) ?? { template, display, amounts: [] }
    current.amounts.push(str(value.amount, '1'))
    groups.set(identity, current)
  }

  const lines = Array.from(groups.values(), ({ template, display, amounts }) =>
    localize(template, dictionary)
      .replaceAll('{amount}', () => totalPrice(amounts, units))
      .replaceAll('{display}', () => display),
  )
  const inline = lines
    .join(configText(config, separatorKey, dictionary))
    .replaceAll(';;', () =>
      configText(config, 'placeholder.price.replace-new-line-symbol', dictionary),
    )
  return { lines, inline, separate, enabled: group.enabled }
}

export function previewPrice(
  entry: Entry,
  dir: Direction,
  board: Inventory,
  files: ConfigFile[],
  dictionary?: Section,
  units = 1,
) {
  const config = companion(files, 'config.yml') ?? stockRoot('config.yml')
  return priceDisplay(entry, dir, board, files, config, dictionary, units).inline
}

// Both shop renderers move navigation buttons below products. Each rendered
// row keeps its real inventory slot so editing never changes layout ordering.
export function gameEntries(slots: Slot[], board: Inventory, config: Section, form: boolean) {
  const layout = board.dialogLayout
  const list = slots.flatMap(slot => {
    const entry = slot.entry
    if (!entry || !plain(entry.name)) return []
    if (board.menu['menu-type'] === 'search' && entry.kind === 'special') return []
    const dialog = child(entry.config, 'dialog')
    const close = Object.values(child(entry.config, 'actions')).some(
      action => lookup(action, 'type') === 'close',
    )
    const itemRow = !form && !close && (dialog.layout ?? layout) === 'item-action-list'
    const sprite =
      dialog['show-sprite'] ?? lookup(config, 'menu.dialog.auto-add-sprite.enabled') ?? true
    const visual = isSection(entry.config['display-item']) ? entry.display : entry.product
    const bedrock = child(visual, 'bedrock')
    const icon = str(bedrock.icon ?? visual['bedrock-icon'])
    const show = form
      ? !!icon || rendererOption(board.menu, config, 'bedrock', 'auto-add-icon.enabled') !== false
      : itemRow || layout === 'ore' || sprite
    // Resolve vanilla texture paths locally. Never fetch URLs from imported YAML.
    const id = icon.startsWith('path;;')
      ? icon
          .split('/')
          .at(-1)
          ?.replace(/\.png$/i, '')
      : undefined
    const art = id && isVanilla(id) ? material(id) : entry.item
    return [{ slot, entry, itemRow, art: show ? art : undefined }]
  })

  function rank(entry: Entry) {
    if (entry.kind === 'product' || entry.path[0] === 'empty-item') return 0
    return entry.path[0] === 'edit-mode-item' ? 1 : 2
  }

  if (board.shop || ['search', 'favourite'].includes(str(board.menu['menu-type']))) {
    list.sort((a, b) => rank(a.entry) - rank(b.entry))
  }
  return list
}

export function amountLimit(entry: Entry, board: Inventory, config: Section) {
  const buy = price(entry, 'buy', board.general).enabled
  const sell = price(entry, 'sell', board.general).enabled
  const kind = buy && sell ? 'default' : buy ? 'only-buy' : 'only-sell'
  const path = 'menu.buy-more-menu.' + kind
  const section =
    entry.config['buy-more-menu'] ??
    board.general['buy-more-menu'] ??
    lookup(config, path) ??
    lookup(stockRoot('config.yml'), path)
  const limit = Number(lookup(section, 'max-amount'))
  return Number.isSafeInteger(limit) ? Math.max(1, limit) : 64
}

export function tradeUnits(entry: Entry, board: Inventory, direction: Direction) {
  const key = 'default-' + direction + '-amount'
  const value = Number(entry.config[key] ?? board.general[key])
  return Number.isSafeInteger(value) && value > 0 ? value : 1
}

export type LoreCondition = { id: string; inverse: boolean; argument?: string }

// ModifyDisplayItem accepts conditions anywhere in a line and grouped negations.
export function parseLoreLine(raw: string) {
  const conditions: LoreCondition[] = []
  const text = raw.replace(
    /\(@([^)]+)\)|@(\p{L})(?:\[([^\]]*)\])?/gu,
    (_, inverse, id, argument) => {
      if (inverse) {
        for (const [, key, arg] of inverse.matchAll(/(\p{L})(?:\[([^\]]*)\])?/gu)) {
          conditions.push({ id: key, argument: arg, inverse: true })
        }
      } else {
        conditions.push({ id, argument, inverse: false })
      }
      return ''
    },
  )
  return { text, conditions }
}

export function formatLoreLine(text: string, conditions: LoreCondition[]) {
  const prefix = conditions.map(({ id, inverse, argument }) => {
    const symbol = '@' + id + (argument == null ? '' : '[' + argument + ']')
    return inverse ? '(' + symbol + ')' : symbol
  })
  return prefix.join('') + text
}

export function entryTooltip(
  entry: Entry,
  board: Inventory,
  files: ConfigFile[],
  config: Section,
  dictionary: Section,
  options: { language?: string; advanced?: boolean; version?: string; extra?: string[] } = {},
) {
  const source = isSection(entry.config['display-item']) ? 'display' : 'product'
  const item = resolveItem(entry[source], files)
  const lore = entryLore(
    { ...entry, [source]: item },
    board,
    files,
    config,
    'inventory',
    dictionary,
  )
  return itemTooltip(item, {
    ...options,
    dictionary,
    fallback: entry.implicitName ? undefined : entry.name,
    lore: options.extra ? lore.concat(options.extra) : lore,
  })
}

// ObjectItemConfig falls back to the shop before ObjectItem consults config.yml.
// Only ConfigManager expands {lang}; product and shop lines are literal templates.
export function displayLore(
  product: Section,
  general: Section,
  config: Section,
  dictionary?: Section,
) {
  const local = product['add-lore']
  const shared = general['add-lore']
  if (Array.isArray(local) && local.length) {
    return { source: 'product', lines: local.map(line => str(line)) }
  }
  if (Array.isArray(shared) && shared.length) {
    return { source: 'general-configs', lines: shared.map(line => str(line)) }
  }
  const key = 'display-item.add-lore'
  const defaults = lookup(config, key) ?? lookup(stockRoot('config.yml'), key)
  if (Array.isArray(defaults) && defaults.includes('{lang}')) {
    const translated = languageValue(key, dictionary)
    if (Array.isArray(translated)) {
      return { source: 'language', lines: translated.map(line => str(line)) }
    }
  }
  return {
    source: 'config.yml',
    lines: Array.isArray(defaults) ? defaults.map(line => str(line)) : [],
  }
}

export function itemLore(entry: Entry) {
  const item = isSection(entry.config['display-item']) ? entry.display : entry.product
  const raw = child(item, 'component').lore ?? item.lore
  return Array.isArray(raw) ? raw.map(line => str(line)) : []
}

export function entryLore(
  entry: Entry,
  board: Inventory,
  files: ConfigFile[],
  config: Section,
  view: Presentation | 'ore' | 'ore-hover' | 'item-action-list',
  dictionary?: Section,
  selectedAmount?: number,
) {
  const lore = itemLore(entry).map(line => localize(line, dictionary))
  if (entry.kind !== 'product') return lore
  const settings = { ...board.general, ...entry.config }
  const buyUnits = selectedAmount ?? tradeUnits(entry, board, 'buy')
  const sellUnits = selectedAmount ?? tradeUnits(entry, board, 'sell')
  const buyPrice = priceDisplay(entry, 'buy', board, files, config, dictionary, buyUnits)
  const sellPrice = priceDisplay(entry, 'sell', board, files, config, dictionary, sellUnits)
  const buy = buyPrice.enabled
  const sell = sellPrice.enabled
  const shared = settings['shared-use-times'] ?? settings['use-times-group']
  const group = shared ? companion(files, 'shared_use_times/' + shared + '.yml') : undefined
  const limit = (dir: Direction, scope: string) => {
    const key = dir + '-limits'
    const data = settings.limits ?? settings[key] ?? group?.limits ?? group?.[key]
    return str(lookup(data, scope), '-1')
  }
  const caps = [
    limit('buy', 'default'),
    limit('buy', 'global'),
    limit('sell', 'default'),
    limit('sell', 'global'),
  ]
  const available: Record<string, boolean> = {
    a: !!buy,
    b: !!sell,
    c: caps[0] !== '-1',
    d: caps[1] !== '-1',
    e: caps[2] !== '-1',
    f: caps[3] !== '-1',
    k: (settings['buy-more'] ?? board.settings['buy-more']) !== false,
    l: (settings['allow-favourite'] ?? board.settings['allow-favourite']) !== false,
    m: !!sell && (settings['sell-all'] ?? board.settings['sell-all']) !== false,
    n: !!(buy || sell),
    q: true,
    u: true,
    v: true,
    x: view === 'form',
    y: view !== 'form',
  }

  function matches(id: string, arg: string) {
    if (id === 't')
      return arg
        .toLowerCase()
        .split(',')
        .some(token => token.trim() === view)
    if (id === 'r') {
      const ids = arg
        .split(',')
        .map(token => token.trim())
        .filter(Boolean)
      return (['buy', 'sell'] as const).some(direction =>
        Object.values(price(entry, direction, board.general).options).some(rule => {
          const shared = str(lookup(rule, 'shared-price'))
          return !!shared && (!ids.length || ids.includes(shared))
        }),
      )
    }
    return !!available[id]
  }

  const click = (key: string, units: number) =>
    configText(config, 'placeholder.click.' + key, dictionary).replaceAll('{amount}', String(units))
  const baseValues: Record<string, string> = {
    'item-name': localize(str(entry.config['display-name'], entry.name), dictionary),
    amount: String(buy ? buyUnits : sellUnits),
    'buy-amount': String(buyUnits),
    'sell-amount': String(sellUnits),
  }

  const values: Record<string, string> = {
    ...baseValues,
    'buy-price': buyPrice.inline,
    'sell-price': sellPrice.inline,
    'buy-click': click(sell ? 'buy' : 'buy-with-no-sell', buyUnits),
    'sell-click': click(buy ? 'sell' : 'sell-with-no-buy', sellUnits),
    'buy-limit-player': caps[0],
    'buy-limit-server': caps[1],
    'sell-limit-player': caps[2],
    'sell-limit-server': caps[3],
    'buy-times-player': '0',
    'buy-times-server': '0',
    'sell-times-player': '0',
    'sell-times-server': '0',
  }
  // ModifyDisplayItem substitutes prices only in add-lore, not in the item's original lore.
  const output = lore.map(line =>
    line.replace(/\{([\w-]+)\}/g, (whole, key) =>
      Object.hasOwn(baseValues, key) ? baseValues[key] : whole,
    ),
  )
  const added: string[] = []
  const { lines } = displayLore(entry.config, board.general, config, dictionary)
  if (lines.length) {
    for (const raw of lines) {
      const { text, conditions } = parseLoreLine(localize(raw, dictionary))
      if (!conditions.every(c => c.inverse !== matches(c.id, c.argument ?? ''))) {
        continue
      }
      const line = conditions.length && !text.trim() ? '' : text
      const token = line.endsWith('{buy-price}')
        ? '{buy-price}'
        : line.endsWith('{sell-price}')
          ? '{sell-price}'
          : ''
      const display = token === '{buy-price}' ? buyPrice : sellPrice
      if (token && display.separate) {
        const prefix = line.slice(0, -token.length)
        for (const priceLine of display.lines) {
          added.push(prefix + priceLine)
        }
      } else {
        added.push(line)
      }
    }
  }
  return output.concat(
    added.map(line =>
      line.replace(/\{([\w-]+)\}/g, (whole, key: string) => {
        if (Object.hasOwn(values, key)) return values[key]
        if (key.startsWith('custom_')) {
          const placeholder = companion(
            files,
            'placeholders/custom_placeholders/' + key.slice(7) + '.yml',
          )
          return str(placeholder?.['default-value'], whole)
        }
        return whole
      }),
    ),
  )
}

export function infoActions(entry: Entry, board: Inventory, config: Section) {
  const buy = price(entry, 'buy', board.general).enabled
  const sell = price(entry, 'sell', board.general).enabled
  const menu = child(config, 'menu')
  const inherited = { ...board.settings, ...board.general, ...entry.config }
  // ConfigManager selects one binding section and the first action matching
  // each click. A product-level table replaces the global bindings.
  const bindings = Object.entries(
    child(isSection(entry.config['click-event']) ? entry.config : menu, 'click-event'),
  )
  const primary: { key: string; label?: string }[] = []
  const extras: typeof primary = []
  const seen = new Set<string>()
  for (const click of clickTypes) {
    const id = bindings.find(([, value]) =>
      str(value)
        .split(';;')
        .some(part => part.trim() === click),
    )?.[0]
    if (!id || id === 'none') {
      continue
    }
    const key =
      id === 'buy-or-sell' ? (buy ? 'buy' : 'sell') : id === 'select-amount' ? 'buy-more' : id
    if (seen.has(key)) {
      continue
    }
    if ((key === 'buy' && !buy) || (key === 'sell' && !sell)) {
      continue
    }
    if (key === 'buy-more' && (!(buy || sell) || inherited['buy-more'] === false)) {
      continue
    }
    if (key === 'sell-all' && (!sell || inherited['sell-all'] === false)) {
      continue
    }
    if (
      key === 'add-favourite' &&
      (inherited['allow-favourite'] ?? inherited['allow-favorite']) === false
    ) {
      continue
    }
    const custom = child(child(menu, 'click-event-actions'), id)
    if ((custom['buy-only'] && !buy) || (custom['sell-only'] && !sell)) {
      continue
    }
    seen.add(key)
    const label = str(custom['display-name']) || undefined
    if (key === 'buy' || key === 'sell') {
      primary.push({ key, label })
    } else {
      extras.push({
        key,
        label: label ?? (['sell-all', 'buy-more'].includes(key) ? undefined : id),
      })
    }
  }
  primary.sort((a, b) => Number(a.key === 'sell') - Number(b.key === 'sell'))
  return [...primary, ...extras, { key: 'back', label: undefined }]
}
