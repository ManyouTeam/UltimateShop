<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { entryLore, infoActions, rendererText } from '../lib/game.ts'
import { arrangeUI, graphicalStyle } from '../lib/menuUI.ts'
import { t } from '../lib/i18n.ts'
import type { Entry, Inventory, Slot } from '../lib/inventory.ts'
import { localize, lookup, plain } from '../lib/text.ts'
import { child, merge, str, type Section } from '../lib/yaml.ts'
import ItemArt from './ItemArt.vue'
import RichText from './RichText.vue'

const props = defineProps<{
  board: Inventory
  slots: Slot[]
  heading: string
  content: string
  dictionary?: Section
  selected?: string
  preview?: boolean
}>()
const emit = defineEmits<{
  choose: [slot: Slot]
  action: [slot: Slot, key: string]
  hover: [event: MouseEvent, slot: Slot]
  leave: []
}>()
const editor = useWorkspace()
const page = ref(0)
const ui = computed(() => graphicalStyle(props.board.menu, editor.config, editor.files))
const layout = computed(() => {
  try {
    return { screen: arrangeUI(props.slots, ui.value) }
  } catch (error) {
    return { error: (error as Error).message }
  }
})
const screen = computed(() => layout.value.screen)
const theme = computed(() => child(ui.value, 'theme'))
const icons = computed(
  () => lookup(editor.config, 'menu.dialog.ore.show-item-icon.enabled') !== false,
)
const showOne = computed(
  () => lookup(editor.config, 'menu.dialog.ore.show-item-icon.auto-hide-one') === false,
)
watch(
  [screen, () => props.selected],
  () => {
    if (!screen.value) return
    const active = screen.value.widgets.find(w => w.entry.id === props.selected)
    if (active && active.page >= 0) {
      page.value = active.page
    } else {
      page.value = Math.min(page.value, screen.value.pages - 1)
    }
  },
  { immediate: true },
)

function flip(key: string) {
  if (!screen.value) return
  const next = page.value + (key === 'previous' ? -1 : 1)
  page.value = Math.max(0, Math.min(next, screen.value.pages - 1))
}

const headers = computed(() =>
  (screen.value?.header ?? []).flatMap(h => {
    if (h.key === 'title') return []
    const text = localize(
      str(h.config.text)
        .replaceAll('{title}', () => props.heading)
        .replaceAll('{content}', () => props.content),
      props.dictionary,
    )
    return plain(text) ? [{ ...h, text }] : []
  }),
)

function card(entry: Entry, slot: Slot, height: number) {
  const product = entry.kind === 'product'
  const options = merge(child(ui.value, 'products'), child(entry.config, 'ui'))
  const title = localize(entry.name, props.dictionary)
  const name = plain(title) || entry.item.name
  const lines = entryLore(
    entry,
    props.board,
    editor.files,
    editor.config,
    'ore',
    props.dictionary,
  ).filter(line => line.trim())
  const look = child(options, 'card')
  const count = Number(look[product ? 'lore-lines' : 'description-lines'] ?? (product ? 6 : 2))
  const lineHeight = 13
  const space =
    height -
    Number(look.padding ?? 9) * 2 -
    Number(look['icon-size'] ?? 32) -
    (product ? 27 : 0) -
    6
  const limit = Math.max(0, Math.min(count, Math.floor(space / lineHeight)))
  const style = {
    '--icon': units(look['icon-size'], 32),
    '--padding': units(look.padding, 9),
    '--size': scale(look['name-size'] ?? options['font-size']),
    '--price-size': scale(look['price-size'], 0.85),
    '--line': units(lineHeight),
  }
  const actions: { key: string; text: string }[] = []
  if (product) {
    const available = infoActions(entry, props.board, editor.config)
    const keys = child(options, 'actions').primary
    for (let key of Array.isArray(keys) ? keys : ['buy', 'sell']) {
      const label = lookup(options, 'actions.labels.' + key)
      if (key === 'select-amount') {
        key = 'buy-more'
      }
      if (key === 'buy-or-sell') {
        key = available.some(a => a.key === 'buy') ? 'buy' : 'sell'
      }
      const action = available.find(action => action.key === key)
      if (!action || actions.some(a => a.key === key)) {
        continue
      }
      const text = localize(
        str(label, action.label ?? dialogText('info.buttons.' + key)),
        props.dictionary,
      )
      actions.push({ key, text: text.replaceAll('{item-name}', () => title) })
      if (actions.length === 2) {
        break
      }
    }
    actions.push({ key: 'details', text: dialogText('details') })
  }
  return { title, name, entry, actions, style, slot, lines: lines.slice(0, limit) }
}

const visible = computed(() =>
  (screen.value?.widgets ?? [])
    .filter(w => w.page < 0 || w.page === page.value)
    .map(w => ({ ...w, ...card(w.entry, w.slot, w.box.height) })),
)
const areas = computed(() =>
  [...(screen.value?.areas.values() ?? [])].filter(
    a => a.data['background-enabled'] ?? a.key === 'sidebar',
  ),
)
const top = computed(() => {
  const first = [...visible.value, ...headers.value, ...(screen.value?.pagination ?? [])].reduce(
    (n, w) => Math.min(n, w.box.y),
    Infinity,
  )
  return Number.isFinite(first) ? Math.max(0, first - 9) : 0
})

function dialogText(key: string) {
  return rendererText(props.board.menu, editor.config, 'dialog', key, props.dictionary)
}
// The plugin stores colors as AARRGGBB, whereas CSS reads RRGGBBAA.
function color(path: string, fallback: string) {
  const value = str(lookup(theme.value, path))
  if (/^#[0-9a-f]{8}$/i.test(value)) return '#' + value.slice(3) + value.slice(1, 3)
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
}

function units(value: unknown, fallback = 0) {
  return 'calc(' + (Number.isFinite(Number(value)) ? Number(value) : fallback) + ' * var(--px))'
}

function scale(value: unknown, fallback = 1) {
  return Math.max(0.2, Math.min(4, Number(value) || fallback)) + 'em'
}

function position(b: { x: number; y: number; width: number; height: number }) {
  return {
    left: units(b.x),
    top: units(b.y - top.value),
    width: units(b.width),
    height: units(b.height),
  }
}

const palette = computed(() => ({
  '--w': screen.value?.canvas.width,
  '--h': Math.max(54, (screen.value?.canvas.height ?? 0) - top.value),
  '--canvas':
    theme.value['background-enabled'] === false ? 'transparent' : color('background', '#000c'),
  '--area': color('sidebar', '#111b30'),
  '--accent': color('accent', '#65e8ef'),
  '--border': color('border', '#425776'),
  '--card': color('card', '#141e30'),
  '--button': color('button.background', '#354861'),
  '--hover': color('button.hover', '#4d789c'),
  '--button-edge': color('button.border', '#6b829f'),
  '--buy': color('buy.background', '#21674d'),
  '--sell': color('sell.background', '#285a89'),
  '--buy-hover': color('buy.hover', '#2d8967'),
  '--sell-hover': color('sell.hover', '#367aaf'),
  '--sell-text': color('sell.text', '#fff'),
  '--ink': color('text', '#fff'),
}))
</script>

<template>
  <div class="ore-panel">
    <div v-if="screen" class="ore-sheet" :style="palette">
      <div v-for="area in areas" :key="area.key" class="ore-area" :style="position(area.bounds)" />
      <div
        v-for="h in headers"
        :key="h.key"
        class="ore-header"
        :style="{
          ...position(h.box),
          fontSize: scale(h.config['font-size']),
          justifyContent: str(h.config.align),
          fontWeight: h.config.bold ? 'bold' : 'normal',
        }"
      >
        <RichText :text="h.text" />
      </div>
      <div
        v-for="w in visible"
        :key="w.slot.index"
        class="ore-widget"
        :class="{ card: w.card, chosen: !preview && selected === w.entry.id }"
        :style="{ ...position(w.box), ...w.style }"
        @mouseenter="emit('hover', $event, w.slot)"
        @mouseleave="emit('leave')"
      >
        <button class="ore-caption" :aria-label="w.name" @click="emit('choose', w.slot)">
          <span class="ore-name">
            <ItemArt
              v-if="icons && w.card"
              :item="w.entry.item"
              :amount="str(w.entry.display.amount ?? w.entry.amount)"
              :show-one="showOne"
            />
            <RichText :text="w.title" />
          </span>
          <span v-if="w.card" class="ore-description">
            <RichText v-for="(line, i) of w.lines" :key="i" :text="line" />
          </span>
        </button>
        <div v-if="w.actions.length && w.card" class="ore-actions">
          <button
            v-for="a of w.actions"
            :key="a.key"
            :class="{ buy: a.key === 'buy', sell: a.key === 'sell' }"
            @click="emit('action', w.slot, a.key)"
          >
            <RichText :text="a.text" />
          </button>
        </div>
      </div>
      <button
        v-for="part of screen.pagination"
        :key="part.key"
        class="ore-page"
        :style="position(part.box)"
        :aria-label="
          part.key === 'indicator' ? undefined : part.key === 'previous' ? t('上一页') : t('下一页')
        "
        :disabled="
          part.key === 'previous' ? !page : part.key === 'next' ? page >= screen.pages - 1 : true
        "
        @click="flip(part.key)"
      >
        {{
          part.key === 'indicator'
            ? page + 1 + ' / ' + screen.pages
            : part.key === 'previous'
              ? '&lt;'
              : '&gt;'
        }}
      </button>
    </div>
    <div v-else class="ore-error" role="alert">Ore · {{ layout.error }}</div>
  </div>
</template>

<style scoped>
.ore-panel {
  display: grid;
  place-items: center;
  min-height: 0;
  flex: 1;
  container-type: size;
  margin: 0 6px;
  overflow: auto;
}
.ore-sheet {
  --px: min(calc(98cqw / var(--w)), calc(98cqh / var(--h)));
  width: calc(var(--px) * var(--w));
  height: calc(var(--px) * var(--h));
  position: relative;
  background: var(--canvas);
  color: var(--ink);
  font-size: calc(var(--px) * 12);
  line-height: 1.16;
  overflow: hidden;
  text-shadow: var(--px) var(--px) #000c;
}
.ore-sheet:not(:lang(zh)) {
  font-size: calc(var(--px) * 14);
}
.ore-sheet > * {
  position: absolute;
  overflow: hidden;
}
.ore-sheet button {
  text-shadow: inherit;
  font: inherit;
}
.ore-area {
  background: var(--area);
}
.ore-header {
  display: flex;
  align-items: center;
  white-space: nowrap;
}
.ore-widget,
.ore-page {
  border: 1px solid var(--button-edge);
  background: var(--button);
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 3);
  padding-inline: calc(var(--px) * 5);
}
.ore-widget.card {
  background: var(--card);
  border-color: var(--border);
  padding: 0;
}
.ore-widget:is(:hover, :focus-within, .chosen),
.ore-page:not(:disabled):hover {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
}
.ore-caption {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 0;
  width: 100%;
  text-align: left;
  flex: 1;
  overflow: hidden;
}
.card .ore-caption {
  justify-content: flex-start;
  gap: calc(3 * var(--px));
  padding: var(--padding);
}
.ore-widget:not(.card) .ore-name > :last-child {
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: left;
  line-height: 1.1;
}
.ore-name {
  display: flex;
  gap: calc(5 * var(--px));
  align-items: center;
  min-width: 0;
  width: 100%;
  font-size: var(--size);
}
.ore-name > :last-child,
.ore-description > *,
.ore-actions button {
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}
.ore-name .item-art {
  width: calc(var(--px) * 16);
  flex: none;
}
.card .ore-name .item-art {
  width: var(--icon);
}
.ore-description {
  font-size: var(--price-size);
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow: hidden;
  line-height: var(--line);
}
.ore-description > span {
  flex: none;
}
.ore-actions {
  display: flex;
  gap: 1px;
  height: calc(27 * var(--px));
  flex: none;
  font-size: 0.86em;
}
.ore-actions button {
  flex: 1;
  min-width: 0;
  background: var(--button);
}
.ore-actions button.buy {
  background: var(--buy);
}
.ore-actions button.sell {
  background: var(--sell);
  color: var(--sell-text);
}
.ore-page {
  align-items: center;
  justify-content: center;
}
.ore-page:disabled:nth-last-child(2) {
  opacity: 1;
}
.ore-actions button:hover,
.ore-widget:not(.card):hover,
.ore-page:not(:disabled):hover {
  background: var(--hover);
}
.ore-actions .buy:hover {
  background: var(--buy-hover);
}
.ore-actions .sell:hover {
  background: var(--sell-hover);
}
.ore-error {
  font: 15px/1.6 var(--sans);
  color: #ffcdcc;
  max-width: 90%;
  padding: 14px;
  background: #1c1418ed;
}
@container (max-width:490px) {
  .ore-sheet {
    --px: max(0.78px, min(calc(98cqw / var(--w)), calc(98cqh / var(--h))));
  }
}
</style>
