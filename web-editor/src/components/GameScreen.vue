<script setup lang="ts">
import { t, languageId, translateFor } from '../lib/i18n.ts'
import { computed, inject, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { child, isSection, str, type Section } from '../lib/yaml.ts'
import { localize, lookup, plain } from '../lib/text.ts'
import {
  amountLimit,
  entryLore,
  gameEntries,
  infoActions,
  previewPrice,
  rendererOption,
  rendererText,
  tradeUnits,
} from '../lib/game.ts'
import { resultLore, sessionKey } from '../lib/preview.ts'
import { type Entry, type Inventory, type Slot } from '../lib/inventory.ts'
import { graphicalSlots } from '../lib/menuUI.ts'
import OrePanel from './OrePanel.vue'
import GameScroll from './GameScroll.vue'
import ItemArt from './ItemArt.vue'
import RichText from './RichText.vue'

const props = defineProps<{
  board: Inventory
  slots: Slot[]
  selected: number
  page: number
  heading: string
  dictionary?: Section
  preview?: boolean
  client?: string
}>()
const emit = defineEmits<{ choose: [slot: Slot]; point: [slot: Slot] }>()
const editor = useWorkspace()
const session = inject(sessionKey, undefined)
const menu = computed(() => props.board.menu)
const dialog = computed(() => child(menu.value, 'dialog'))
const form = computed(() => editor.presentation === 'form')
const renderer = computed(() => (form.value ? 'bedrock' : 'dialog'))
const ore = computed(() => !form.value && props.board.dialogLayout === 'ore')
const viewSlots = computed(() =>
  ore.value ? graphicalSlots(props.board, props.client ?? languageId.value) : props.slots,
)
const detail = ref<number>()
const amount = ref('1')
const units = ref<number>()
const input = ref(false)
const query = ref(session?.state.keywords ?? '')
const entering = ref(false)
const submit = computed(() => translateFor(props.client ?? languageId.value, '提交'))
const warning = ref(false)
const popover = ref<{ lines: string[]; style: Record<string, string> }>()

function point(event: MouseEvent, slot: Slot) {
  emit('point', slot)
  if (form.value || !slot.entry) return
  const context = ore.value ? 'ore-hover' : list.value ? 'item-action-list' : 'dialog'
  const text = [
    ...entryLore(
      slot.entry,
      slot.origin ?? props.board,
      editor.files,
      editor.config,
      context,
      props.dictionary,
    ),
    ...resultLore(slot, menu.value, props.dictionary, session?.state.editing),
  ]
  if (!text[0]) {
    text.shift()
  }
  if (!text.at(-1)) {
    text.pop()
  }
  if (!text.length) return
  const button = event.currentTarget as HTMLElement
  const frame = button.closest('.game-window')!.getBoundingClientRect()
  const rect = button.getBoundingClientRect()
  const left = event.clientX - frame.left
  const y = rect.y + rect.height / 2 - frame.y
  const style = {
    [left > frame.width / 2 ? 'right' : 'left']:
      Math.min(frame.width * 0.46, Math.min(left, frame.width - left) + 10) + 'px',
    [y > frame.height / 2 ? 'bottom' : 'top']: Math.min(y, frame.height - y) + 'px',
  }
  popover.value = { lines: text, style }
}

const selectedSlot = computed(() =>
  detail.value === undefined ? undefined : viewSlots.value[detail.value],
)
const item = computed(() => selectedSlot.value?.entry)
const shop = computed(() => selectedSlot.value?.origin ?? props.board)
const editing = computed(
  () => session?.state.editing && selectedSlot.value?.resultIndex !== undefined,
)
const limit = computed(() => (item.value ? amountLimit(item.value, shop.value, editor.config) : 1))
const search = computed(() => menu.value['menu-type'] === 'search' && !item.value)
const entries = computed(() => gameEntries(viewSlots.value, props.board, editor.config, form.value))
const items = computed(() => entries.value.filter(row => row.itemRow))
const buttons = computed(() => entries.value.filter(row => !row.itemRow))
const list = computed(
  () =>
    !form.value &&
    !item.value &&
    (props.board.dialogLayout === 'item-action-list' || items.value.length > 0),
)
const single = computed(
  () =>
    !form.value &&
    !search.value &&
    !item.value &&
    (ore.value || (list.value && buttons.value.length < 2) || !buttons.value.length),
)
const columns = computed(() =>
  form.value || single.value
    ? 1
    : item.value
      ? 2
      : Math.max(1, Math.min(9, Number(dialog.value.columns) || 2)),
)
const width = computed(() =>
  item.value ? 150 : Math.max(1, Math.min(1024, Number(dialog.value['button-width']) || 150)),
)
const quantityKey = computed(() => (form.value ? 'buy-or-sell' : 'buy-more'))
watch([() => props.board, () => props.page, renderer], () => {
  detail.value = undefined
  popover.value = undefined
  query.value = session?.state.keywords ?? ''
  entering.value = false
  input.value = warning.value = false
})

function translate(text: string) {
  return localize(text, props.dictionary)
    .replaceAll('{shop-name}', () =>
      localize(str(shop.value.settings['shop-name'], props.heading), props.dictionary),
    )
    .replaceAll('{shop-id}', () => shop.value.shopId)
    .replaceAll('{index}', String((selectedSlot.value?.resultIndex ?? 0) + 1))
    .replaceAll('{page}', String(props.page + 1))
    .replaceAll('{max-page}', String(props.board.pages))
    .replaceAll('{item-name}', () =>
      localize(str(item.value?.config['display-name'], item.value?.name), props.dictionary),
    )
    .replaceAll('{amount}', amount.value)
}

function option(key: string) {
  return rendererOption(shop.value.menu, editor.config, renderer.value, key)
}

function label(key: string) {
  return translate(
    rendererText(
      editing.value ? menu.value : shop.value.menu,
      editor.config,
      renderer.value,
      key,
      props.dictionary,
    ),
  )
}

const title = computed(() => {
  if (editing.value) return label('favourite-edit.title')
  return item.value
    ? label(input.value ? quantityKey.value + '.title' : 'info.title')
    : props.heading
})
const content = computed(() =>
  translate(str(child(menu.value, renderer.value).content ?? menu.value.content)),
)
const actions = computed(() =>
  item.value ? infoActions(item.value, shop.value, editor.config) : [],
)
const lore = computed(() =>
  item.value
    ? entryLore(
        item.value,
        shop.value,
        editor.files,
        editor.config,
        editor.presentation,
        props.dictionary,
        units.value,
      )
    : [],
)

function prices(entry: Entry, source: Inventory) {
  return {
    buy: previewPrice(entry, 'buy', source, editor.files, props.dictionary),
    sell: previewPrice(entry, 'sell', source, editor.files, props.dictionary),
  }
}

function extraLine(entry: Entry, source = props.board) {
  if (!form.value) return ''
  const { buy, sell } = prices(entry, source)
  const key = 'price-extra-line.' + (buy && sell ? 'default' : buy ? 'only-buy' : 'only-sell')
  const visual = isSection(entry.config['display-item']) ? entry.display : entry.product
  const own = child(visual, 'bedrock')['extra-line']
  const value =
    own === '{lang}'
      ? '{lang:menu.bedrock.' + key + '}'
      : (own ??
        (entry.kind === 'product' && (buy || sell)
          ? rendererText(source.menu, editor.config, 'bedrock', key, props.dictionary)
          : ''))
  return translate(str(value)).replaceAll('{buy-price}', buy).replaceAll('{sell-price}', sell)
}

function submitSearch() {
  if (!session) {
    editor.modal = 'preview'
    return
  }
  if (form.value && !entering.value) {
    entering.value = true
    return
  }
  session.state.keywords = query.value.trim()
  entering.value = false
}

function close() {
  if (entering.value) {
    query.value = session?.state.keywords ?? ''
    entering.value = false
    return
  }
  if (editor.modal === 'preview') {
    editor.modal = ''
  } else {
    editor.presentation = 'inventory'
  }
}

function choose(slot: Slot) {
  popover.value = undefined
  emit('choose', slot)
  const entry = slot.entry
  if (!props.preview || entry?.kind !== 'product') return
  const direct = slot.origin
    ? ''
    : (lookup(entry.config, 'bedrock.click-event') ??
      rendererOption(menu.value, editor.config, 'bedrock', 'click-event'))
  if (form.value && str(direct).trim() && direct !== 'select-amount') {
    return editor.notify(t('预览模式不执行交易。'))
  }
  detail.value = slot.index
  units.value = undefined
  input.value = form.value && direct === 'select-amount'
  amount.value = input.value
    ? ''
    : String(tradeUnits(entry, shop.value, prices(entry, shop.value).buy ? 'buy' : 'sell'))
}

function toolbar(slot: Slot, key: string) {
  if (!props.preview || key === 'details') return choose(slot)
  if (key === 'buy-more' || key === 'add-favourite') {
    choose(slot)
    activate(key)
    return
  }
  editor.notify(t('预览模式不执行交易或命令。'))
}

function activate(key: string) {
  if (key === 'back') {
    detail.value = undefined
  } else if (editing.value && session) {
    session.change(selectedSlot.value!.resultIndex!, key)
    detail.value = undefined
  } else if (key === 'add-favourite' && item.value && session) {
    const added = session.add(shop.value, item.value)
    editor.notify(added ? t('已加入本次预览的收藏夹。') : t('本次预览已收藏此商品。'))
  } else if (key === 'buy-more') {
    amount.value = form.value ? '' : '1'
    input.value = true
  } else {
    editor.notify(t('预览模式不执行交易或命令。'))
  }
}

function confirmAmount() {
  if (!/^[1-9]\d*$/.test(amount.value)) return editor.notify(t('交易份数必须为正整数。'), true)
  units.value = Math.min(Number(amount.value), limit.value)
  amount.value = String(units.value)
  input.value = false
}
</script>

<template>
  <div
    class="game-window"
    :class="{ 'bedrock-form': form, 'java-dialog': !form, 'item-list': list }"
    :style="{ '--columns': columns, '--button-width': width }"
  >
    <div class="game-heading">
      <RichText :text="title" />
      <button
        v-if="form"
        class="mc-x"
        :aria-label="preview ? t('关闭表单') : t('返回箱子视图')"
        @click="close"
      >
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M1 1h2v2h1v1h2V3h1V1h2v2H8v1H7v2h1v1h1v2H7V8H6V7H4v1H3v1H1V7h1V6h1V4H2V3H1z" />
        </svg>
      </button>
      <button
        v-else
        class="mc-alert game-button"
        :aria-label="t('对话框提示')"
        :aria-pressed="warning"
        @click="warning = !warning"
      />
      <div v-if="warning" class="mc-notice" role="status">
        {{ t('此对话框由服务器提供。预览不会执行服务器命令。') }}
      </div>
    </div>

    <OrePanel
      v-if="ore"
      v-show="!item"
      :key="board.shopId"
      :board="board"
      :heading="heading"
      :content="content"
      :slots="viewSlots"
      :selected="preview ? undefined : editor.selected?.id"
      :dictionary="dictionary"
      :preview="preview"
      @choose="choose"
      @action="toolbar"
      @hover="point"
      @leave="popover = undefined"
    />
    <GameScroll
      v-if="!ore || item"
      :key="
        [
          heading,
          page,
          renderer,
          detail,
          input,
          entering,
          session?.state.keywords,
          session?.state.editing,
        ].join('/')
      "
    >
      <template v-if="editing">
        <p><RichText :text="label('favourite-edit.content')" /></p>
        <div class="game-items">
          <button
            v-for="action in ['forward', 'backward', 'remove', 'back']"
            :key="action"
            class="game-button"
            @click="activate(action)"
          >
            <RichText :text="label('favourite-edit.buttons.' + action)" />
          </button>
        </div>
      </template>
      <template v-else-if="item">
        <template v-if="input">
          <ItemArt v-if="!form && option('buy-more.display-item') !== false" :item="item.item" />
          <label v-if="form" class="mc-input">
            {{ label('buy-or-sell.buttons.amount.name') }}
            <input
              v-model="amount"
              inputmode="numeric"
              :placeholder="label('buy-or-sell.buttons.amount.tip')"
              @keydown.enter="confirmAmount"
            />
          </label>
          <label v-else class="mc-quantity">
            <input
              type="range"
              min="1"
              :max="limit"
              step="1"
              v-model="amount"
              :aria-label="label('buy-more.input')"
              @keydown.enter="confirmAmount"
            />
            <span>{{ label('buy-more.input') }}: {{ amount }}</span>
          </label>
          <div class="game-items">
            <button class="game-button" @click="confirmAmount">
              {{ form ? submit : label('buy-more.buttons.confirm') }}
            </button>
          </div>
        </template>
        <template v-else>
          <div v-if="lore.length" class="mc-info">
            <p v-for="(line, i) of lore" :key="i"><RichText :text="line" /></p>
          </div>
          <ItemArt
            v-if="!form && option('info.display-item') !== false"
            :item="item.item"
            :amount="str(item.display.amount ?? item.amount)"
          />
          <div class="game-items">
            <button
              v-for="action of actions"
              :key="action.key"
              class="game-button"
              @click="activate(action.key)"
            >
              <RichText
                :text="action.label ? translate(action.label) : label('info.buttons.' + action.key)"
              />
            </button>
          </div>
        </template>
      </template>
      <template v-else>
        <p v-if="content && !entering"><RichText :text="content" /></p>
        <div v-if="items.length && !entering" class="mc-items">
          <button
            v-for="row of items"
            :key="row.slot.index"
            class="mc-item"
            :aria-pressed="row.slot.index === selected"
            @mouseenter="point($event, row.slot)"
            @mouseleave="popover = undefined"
            @focus="emit('point', row.slot)"
            @click="choose(row.slot)"
          >
            <ItemArt
              :item="row.entry.item"
              :amount="str(row.entry.display.amount ?? row.entry.amount)"
            />
            <RichText :text="translate(row.entry.name)" />
          </button>
        </div>
        <label v-if="search && (!form || entering)" class="mc-input">
          {{ label('search.input') }}
          <input
            v-model="query"
            type="search"
            :readonly="!session"
            @click="!session && submitSearch()"
            @keydown.enter="submitSearch"
          />
        </label>
        <div v-if="(buttons.length || search) && !single" class="game-items">
          <button v-if="search" class="game-button" @click="submitSearch">
            <RichText :text="entering ? submit : label('search.buttons.search')" />
          </button>
          <div v-for="row of entering ? [] : buttons" :key="row.slot.index" class="game-row">
            <ItemArt v-if="form && row.art" :item="row.art" @click="choose(row.slot)" />
            <button
              class="game-button"
              :aria-label="plain(translate(row.entry.name))"
              :aria-pressed="row.slot.index === selected"
              @mouseenter="point($event, row.slot)"
              @mouseleave="popover = undefined"
              @focus="emit('point', row.slot)"
              @click="choose(row.slot)"
            >
              <ItemArt v-if="!form && row.art" :item="row.art" />
              <span class="game-caption">
                <RichText :text="translate(row.entry.name)" />
                <small v-if="form && extraLine(row.entry, row.slot.origin)">
                  <RichText :text="extraLine(row.entry, row.slot.origin)" />
                </small>
              </span>
            </button>
          </div>
        </div>
        <p
          v-if="
            search && !entering && session?.state.keywords && !entries.some(row => row.slot.origin)
          "
          class="no-content"
        >
          {{ t('当前项目中没有匹配的商品。') }}
        </p>
        <p v-if="!entries.length && !search" class="no-content">
          {{ t('当前界面没有可见的商品或按钮。') }}
        </p>
      </template>
    </GameScroll>
    <div v-if="popover" class="game-tooltip mc-tip" :style="popover.style">
      <div v-for="(line, i) of popover.lines" :key="i"><RichText :text="line" /></div>
    </div>
    <div v-if="single" class="game-items mc-footer">
      <button v-if="!ore && buttons[0]" class="game-button" @click="choose(buttons[0].slot)">
        <ItemArt v-if="buttons[0].art" :item="buttons[0].art" />
        <RichText :text="translate(buttons[0].entry.name)" />
      </button>
      <button v-else class="game-button" @click="close">
        <RichText :text="label('default-button')" />
      </button>
    </div>
  </div>
</template>
