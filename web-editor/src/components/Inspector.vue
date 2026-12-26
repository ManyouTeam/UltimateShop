<script setup lang="ts">
import { languageId, t } from '../lib/i18n.ts'
import { computed, nextTick, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { child, isSection, put, str } from '../lib/yaml.ts'
import {
  directions as dirs,
  price,
  priceRule,
  checkPrice,
  type PriceRule,
  type Direction,
} from '../lib/prices.ts'
import { renameEntry, setAmount, setDisplay, setPrice } from '../lib/edits.ts'
import { material } from '../lib/materials.ts'
import {
  groupFor,
  groupInfo,
  productGroups,
  buttonGroups,
  type EntryGroup,
} from '../lib/entryGroups.ts'
import { decorations, legacyColors, localize, nameFormats, plain } from '../lib/text.ts'
import { entryName } from '../lib/inventory.ts'
import { fileId, isMenu, isShop } from '../lib/files.ts'
import { actionNames } from '../lib/catalog.ts'
import { isBranch } from '../lib/hierarchy.ts'
import { newRule } from '../lib/formats.ts'
import OptionIcon from './OptionIcon.vue'
import RequirementTags from './RequirementTags.vue'
import { ruleRequirements } from '../lib/requirements.ts'
import RichText from './RichText.vue'
import { displayLore, entryLore, entryTooltip, itemLore } from '../lib/game.ts'
import ExpressionDialog from './ExpressionDialog.vue'
import Icon from './Icon.vue'
import ItemArt from './ItemArt.vue'

const editor = useWorkspace()
const entry = computed(() => editor.selected!)
const board = computed(() => editor.inv!)
const product = computed(() => entry.value?.kind === 'product')
const variants = computed(() => isSection(child(entry.value?.config, 'display-item').default))
const locked = computed(
  () => !!entry.value?.inherited || !['product', 'button'].includes(entry.value?.kind),
)
const palette = ref(false)
const editingLore = ref<'item' | 'template'>()
const lore = computed(() => itemLore(entry.value).join('\n'))
const loreTemplate = computed(() => {
  const { general } = board.value
  const current = displayLore(entry.value.config, general, editor.config, editor.dictionary)
  const inherited =
    current.source === 'product'
      ? displayLore({}, general, editor.config, editor.dictionary)
      : current
  return {
    value: current.lines.join('\n'),
    defaults: {
      text: inherited.lines.join('\n'),
      local: current.source === 'product',
      source:
        inherited.source === 'language'
          ? 'config.yml → ' + languageId.value + '.yml'
          : inherited.source,
    },
  }
})
const preview = computed(() => {
  if (editor.presentation === 'inventory') {
    return entryTooltip(entry.value, board.value, editor.files, editor.config, editor.dictionary, {
      advanced: editor.advancedTooltips,
      version: editor.componentVersion,
    })
  }
  const lines = entryLore(
    entry.value,
    board.value,
    editor.files,
    editor.config,
    editor.presentation,
    editor.dictionary,
  )
  return lines.length ? { name: '', lines } : undefined
})
watch([() => editor.path, () => editor.index, () => editor.loose], () => {
  palette.value = false
  editingLore.value = undefined
})
const action = computed(() => {
  const actions = child(entry.value?.config, 'actions')
  const id = entry.value?.fieldOrder.actions[0] ?? Object.keys(actions)[0] ?? '1'
  return { id, fields: child(actions, id), count: Object.keys(actions).length }
})
const types = computed<Record<string, [string, string, string]>>(() => ({
  back: [t('返回上级'), 'menu', t('备用菜单 ID')],
  close: [t('关闭菜单'), '', ''],
  message: [t('发送消息'), 'message', t('消息内容')],
  open_menu: [t('打开菜单'), 'menu', t('菜单 ID')],
  shop_menu: [t('打开商店'), 'shop', t('商店 ID')],
  player_command: [t('玩家命令'), 'command', t('命令')],
  console_command: [t('控制台命令'), 'command', t('命令')],
  sound: [t('播放音效'), 'sound', t('音效 ID')],
}))
const actionType = computed(() => str(action.value.fields.type))
const actionField = computed(() => types.value[actionType.value]?.[1])
const targets = computed(() => {
  if (actionField.value === 'shop') return editor.fileList.filter(file => isShop(file.path))
  if (actionField.value === 'menu') {
    return editor.fileList.filter(
      file => isMenu(file.path) && !file.path.includes('/shop_menu_templates/'),
    )
  }
  return []
})
const prices = computed(() => ({
  buy: price(entry.value, 'buy', board.value.general),
  sell: price(entry.value, 'sell', board.value.general),
}))
const priceIssue = computed(() => {
  for (const dir of dirs) {
    for (const row of prices.value[dir].list) {
      const message = checkPrice(row)
      if (message)
        return [dir === 'buy' ? t('购买价格') : t('出售价格'), row.key, message].join(' · ')
    }
  }
  return ''
})
const currency = computed(() => {
  const values = new Set(
    Object.values(prices.value).flatMap(p =>
      p.list.map(row =>
        row.shared ? t('共享价格') : row.type === 'material' ? t('以物易物') : row.currency,
      ),
    ),
  )
  return values.size === 0 ? t('设置货币') : values.size === 1 ? [...values][0] : t('多种货币')
})
const contents = computed(() => {
  const values = child(entry.value.config, 'products')
  return entry.value.fieldOrder.products.map(key => priceRule(key, child(values, key)))
})

function describe(row: PriceRule) {
  if (row.type === 'material') {
    return (
      plain(str(row.rule.name)) || (editor.saved.get(row.reference) ?? material(row.reference)).name
    )
  }
  return row.currency
}

const groups = computed(() =>
  (product.value ? productGroups : buttonGroups).map(id => {
    const count = Object.keys(entry.value.config).filter(
      key => groupFor(key, editor.config, product.value) === id,
    ).length
    const info =
      id === 'prices'
        ? currency.value
        : id === 'contents'
          ? t('{0} 项', contents.value.length)
          : !count
            ? t('未配置')
            : id === 'limits' || id === 'rules'
              ? t('{0} 项', count)
              : ''
    return { id, ...groupInfo(id), info }
  }),
)

async function expand(id: EntryGroup, relative: string[] = [], dir?: Direction) {
  if (
    !dir &&
    !relative.length &&
    editor.expanded &&
    editor.topic === id &&
    editor.form.path.length === entry.value.path.length
  ) {
    editor.collapse()
    return
  }
  editor.openGroup(id, relative)
  await nextTick()
  if (dir) {
    document
      .querySelector<HTMLElement>('.price-group[data-dir="' + dir + '"]')
      ?.scrollIntoView({ block: 'nearest' })
  }
  if (window.matchMedia('(max-width:740px)').matches) {
    document.querySelector('.layout-stage')?.scrollIntoView({ block: 'start' })
  }
}

const mini = ref(false)
const formats = computed(() => nameFormats(entry.value.name))
const rgb = computed(() => formats.value.color ?? '#ffffff')
const amount = computed(() => Number(entry.value.amount))
const numeric = computed(() => Number.isInteger(amount.value) && amount.value > 0)
watch(
  () => editor.expanded,
  async (show, previous) => {
    if (!previous || show || !editor.topic) return
    await nextTick()
    const group = document.querySelector<HTMLElement>(
      '.property-group[data-group="' + editor.topic + '"]',
    )
    const active =
      group?.querySelector<HTMLElement>('[aria-current=true]') ??
      group?.querySelector<HTMLElement>('.property-title')
    active?.focus({ preventScroll: true })
    active?.scrollIntoView({ block: 'nearest' })
  },
)

function currentPrice(dir: Direction, row: PriceRule) {
  const at = editor.form.path
  const depth = entry.value.path.length
  return (
    editor.topic === 'prices' && at[depth] === prices.value[dir].group && at[depth + 1] === row.key
  )
}

function rename(event: Event) {
  const input = event.target as HTMLInputElement
  const id = input.value.trim()
  if (id === entry.value.id) return
  const relative = editor.form.path.slice(entry.value.path.length)
  if (editor.edit((doc, inv) => renameEntry(doc, inv, entry.value, id))) {
    if (editor.loose) {
      editor.focusId(id)
    }
    if (editor.expanded) {
      editor.openGroup(editor.topic, relative)
    }
  } else {
    input.value = entry.value.id
  }
}

function changeAmount(value: string, input?: HTMLInputElement) {
  const text = value.trim()
  if (
    !text ||
    (Number.isFinite(Number(text)) && (!Number.isInteger(Number(text)) || Number(text) < 1))
  ) {
    editor.notify(t('数量应为正整数或占位符。'), true)
    if (input) {
      input.value = entry.value.amount
    }
    return
  }
  editor.edit(doc => setAmount(doc, entry.value, text), 'quantity')
}

function amountChange(event: Event) {
  const input = event.target as HTMLInputElement
  changeAmount(input.value, input)
}

function changeName(value: string) {
  editor.edit(doc => setDisplay(doc, entry.value, 'name', value || undefined), 'name')
}

function previewDescription(text: string) {
  if (editingLore.value === 'item') {
    return text.split('\n').map(line => localize(line, editor.dictionary))
  }
  const item = entry.value
  return entryLore(
    { ...item, config: { ...item.config, 'add-lore': text ? text.split('\n') : [] } },
    board.value,
    editor.files,
    editor.config,
    editor.presentation,
    editor.dictionary,
  )
}

function saveDescription(text: string, reset = false) {
  const item = editingLore.value === 'item'
  if (reset || text !== (item ? lore.value : loreTemplate.value.value)) {
    const lines = reset || !text ? undefined : text.split('\n')
    const saved = editor.edit(doc => {
      if (item) {
        setDisplay(doc, entry.value, 'lore', lines)
      } else {
        put(doc, [...entry.value.path, 'add-lore'], lines)
      }
    })
    if (!saved) {
      return
    }
  }
  editingLore.value = undefined
}

function togglePalette() {
  palette.value = !palette.value
  if (palette.value) {
    mini.value = !/^[&§]/.test(entry.value.name)
  }
}

function colorName(hex: string, index?: number) {
  const code = index === undefined ? hex : index.toString(16)
  changeName(formats.value.replace('color', mini.value ? '<' + hex + '>' : '&' + code))
}

function customColor(event: Event) {
  const input = event.target as HTMLInputElement
  const hex = input.value.trim().replace(/^#/, '')
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    colorName('#' + hex.toLowerCase())
  } else {
    input.value = rgb.value
  }
}

function toggleDecoration({ tag, code }: (typeof decorations)[number]) {
  const token = mini.value ? '<' + tag + '>' : '&' + code
  changeName(formats.value.replace(tag, formats.value.prefix.has(tag) ? '' : token))
}

function changePrice(dir: Direction, event: Event) {
  const el = event.target as HTMLInputElement
  const input = el.value.trim()
  const prev = prices.value[dir]

  function apply() {
    if (!editor.edit((doc, inv) => setPrice(doc, entry.value, dir, input, inv.general))) {
      el.value = prev.amount
    }
  }

  if (!input && prev.enabled) {
    el.value = prev.amount
    const action = dir === 'buy' ? t('购买') : t('出售')
    editor.ask(
      t('关闭{0}？', action),
      t('此操作将移除此商品的{0}价格规则。', action),
      t('关闭{0}', action),
      apply,
    )
  } else if (input && Number(input) < 0) {
    editor.notify(t('价格不能小于 0。'), true)
    el.value = prev.amount
  } else if (input && input !== prev.amount) {
    apply()
  }
}

function changeAction(event: Event) {
  const type = (event.target as HTMLSelectElement).value
  const old = action.value.id
  const update = () => {
    if (
      editor.edit(doc =>
        put(doc, [...entry.value.path, 'actions', old], type ? newRule('action', type) : undefined),
      ) &&
      type &&
      !types.value[type]
    ) {
      expand('rules', ['actions', old])
    }
  }
  if (actionType.value) {
    ;(event.target as HTMLSelectElement).value = actionType.value
    editor.ask(
      t('更换点击动作？'),
      t('将替换首个动作及其参数，其他动作保持不变。'),
      t('更换动作'),
      update,
    )
  } else {
    update()
  }
}

function openPrice(dir: Direction, row: PriceRule) {
  const current = prices.value[dir]
  expand('prices', [current.group, row.key])
  editor.itemFormat = row.type === 'material' || row.type === 'hook'
}

function editAction(event: Event) {
  editor.edit(doc =>
    put(
      doc,
      [...entry.value.path, 'actions', action.value.id, actionField.value],
      (event.target as HTMLInputElement).value,
    ),
  )
}

function openItem() {
  if (locked.value) {
    return editor.openEntry(entry.value.config['display-item'] ? ['display-item'] : [])
  }
  if (entry.value.config['display-item']) {
    expand('display', ['display-item'])
  } else if (entry.value.productKey) {
    expand('contents', ['products', entry.value.productKey])
  } else {
    expand('display')
  }
}

function startMove() {
  editor.collapse()
  editor.presentation = 'inventory'
  editor.moving = !editor.moving
  if (editor.moving) {
    document.querySelector('.board')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
}
</script>

<template>
  <aside class="panel inspector">
    <div class="panel-heading">
      <h2>
        <Icon name="sliders-horizontal" :size="22" />
        {{ !entry || product ? t('商品属性') : t('按钮属性') }}
      </h2>
      <div v-if="entry && !locked" class="inline-actions">
        <button
          class="icon-btn"
          :title="product ? t('商品 YAML') : t('按钮 YAML')"
          :aria-label="product ? t('商品 YAML') : t('按钮 YAML')"
          @click="editor.modal = 'fragment'"
        >
          <Icon name="code" :size="18" />
        </button>
        <button
          v-if="!editor.slot?.dynamic && !(editor.loose && board.markers.length)"
          class="icon-btn"
          :aria-pressed="editor.moving"
          :title="t('选择目标槽位')"
          :aria-label="t('移动到其他槽位')"
          @click="startMove"
        >
          <Icon name="move" :size="18" />
        </button>
        <button
          class="icon-btn"
          :title="t('复制 (Ctrl+D)')"
          :aria-label="t('复制当前条目')"
          @click="editor.duplicate()"
        >
          <Icon name="copy" :size="19" />
        </button>
        <button
          class="icon-btn danger-text"
          :title="t('移除 (Delete)')"
          :aria-label="t('移除当前条目')"
          @click="editor.remove()"
        >
          <Icon name="trash" :size="19" />
        </button>
      </div>
    </div>
    <div v-if="!entry" class="empty-inspector">
      <OptionIcon name="crate" :size="60" />
      <h3>
        {{ editor.slot?.placeholder || t('空槽位') }}
        {{ editor.index >= 0 ? '#' + editor.index : '' }}
      </h3>
      <template v-if="!editor.slot?.placeholder && !editor.slot?.dynamic">
        <button
          v-if="board.shop && (!board.markers.length || editor.slot?.auto !== undefined)"
          class="btn purple"
          @click="editor.openPicker('product', editor.slot)"
        >
          <Icon name="plus" />
          {{ t('添加商品') }}
        </button>
        <button
          v-if="isBranch(editor.path)"
          class="btn purple"
          @click="editor.showHierarchy(editor.path, undefined, editor.index)"
        >
          <Icon name="plus" />
          {{ t('添加菜单入口') }}
        </button>
        <button
          v-if="editor.slot?.auto === undefined"
          class="btn"
          @click="editor.openPicker('button', editor.slot)"
        >
          {{ t('添加菜单按钮') }}
        </button>
      </template>
      <button v-else class="btn" @click="editor.openForm([...board.menuPath, 'layout'])">
        {{ t('配置槽位') }}
      </button>
    </div>
    <div
      v-else
      :key="editor.path + ':' + entry.id"
      class="properties scroll"
      @keydown.enter="
        ($event.target as HTMLElement).tagName === 'INPUT' && ($event.target as HTMLElement).blur()
      "
    >
      <div class="item-summary">
        <button
          class="item-frame"
          :title="t('编辑物品属性')"
          :aria-label="t('编辑物品属性')"
          @click="openItem"
        >
          <ItemArt :item="entry.item" />
        </button>
        <div class="summary-name">
          <h3 :title="entryName(entry)">{{ entryName(entry) }}</h3>
          <small v-if="locked" :title="entry.item.id">{{ entry.item.id || entry.id }}</small>
          <label v-else class="entry-id">
            ID
            <input
              :value="entry.id"
              :aria-label="(product ? t('商品') : t('按钮')) + ' ID'"
              spellcheck="false"
              :title="entry.id"
              @change="rename"
            />
          </label>
        </div>
        <button
          v-if="!locked && !variants"
          class="icon-btn replace"
          :title="t('更换物品')"
          :aria-label="t('更换物品')"
          @click="editor.openPicker('replace')"
        >
          <Icon name="refresh" :size="19" />
        </button>
      </div>

      <template v-if="locked">
        <p class="muted" v-if="entry.inherited">
          {{ t('此按钮来自模板 {0}。请在菜单模板中修改。', board.templateId) }}
        </p>
        <p class="muted" v-else>{{ t('此按钮为菜单专用按钮，可配置展示物品与功能参数。') }}</p>
        <button class="btn purple" @click="editor.openEntry()">
          {{ entry.inherited ? t('打开模板配置') : t('编辑完整配置') }}
        </button>
      </template>

      <template v-else>
        <section
          v-for="g of groups"
          :key="g.id"
          class="property-group"
          :data-group="g.id"
          :class="{ current: editor.expanded && editor.topic === g.id }"
        >
          <button
            class="property-title"
            :aria-label="g.title"
            :aria-expanded="editor.expanded && editor.topic === g.id"
            @click="expand(g.id)"
          >
            <OptionIcon :name="g.icon" :size="20" />
            <strong>{{ g.title }}</strong>
            <small v-if="g.info" :title="g.info">{{ g.info }}</small>
            <Icon name="chevron-right" :size="16" />
          </button>
          <template v-if="g.id === 'display' && variants">
            <p class="muted">{{ t('该物品的外观随条件变化，布局中显示默认外观。') }}</p>
            <button class="btn" @click="openItem">{{ t('编辑条件外观') }}</button>
          </template>
          <template v-else-if="g.id === 'display'">
            <div class="prop-field" @keydown.esc.prevent="palette = false">
              <label for="display-name">{{ t('显示名称') }}</label>
              <div class="field-with-icon">
                <input
                  id="display-name"
                  :value="entry.namePath ? entry.name : ''"
                  :placeholder="entry.name"
                  @input="changeName(($event.target as HTMLInputElement).value)"
                />
                <button
                  class="icon-btn color-btn"
                  :title="t('文字颜色')"
                  :aria-label="t('文字颜色')"
                  :aria-expanded="palette"
                  @click="togglePalette"
                >
                  <span></span>
                </button>
              </div>
              <div v-if="palette" class="color-picker">
                <div class="name-preview"><RichText :text="entry.name" /></div>
                <button
                  v-for="(hex, n) of legacyColors"
                  :key="hex"
                  class="swatch"
                  :style="{ background: hex }"
                  :title="'&' + n.toString(16)"
                  :aria-label="t('颜色 &{0}', n.toString(16))"
                  :aria-pressed="formats.color === hex"
                  @click="colorName(hex, n)"
                ></button>
                <div class="rgb-row">
                  <input
                    type="color"
                    :value="rgb"
                    :aria-label="t('自定义颜色')"
                    @change="customColor"
                  />
                  <input
                    :value="rgb"
                    aria-label="RGB HEX"
                    spellcheck="false"
                    maxlength="7"
                    @change="customColor"
                    @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
                  />
                  <button
                    class="link"
                    :disabled="!formats.color"
                    @click="changeName(formats.replace('color', ''))"
                  >
                    {{ t('清除颜色') }}
                  </button>
                </div>
                <div class="format-row">
                  <button
                    v-for="d of decorations"
                    :key="d.tag"
                    :class="d.tag"
                    :aria-label="t(d.label)"
                    :title="t(d.label)"
                    :aria-pressed="formats.prefix.has(d.tag)"
                    @click="toggleDecoration(d)"
                  >
                    {{ d.symbol }}
                  </button>
                  <label class="toggle-label">
                    MiniMessage
                    <input v-model="mini" type="checkbox" class="switch" />
                  </label>
                </div>
              </div>
            </div>

            <div class="prop-field">
              <div class="description-actions">
                <button class="link edit-description" @click="editingLore = 'item'">
                  <Icon name="pencil" :size="14" />
                  {{ t('编辑物品描述') }}
                </button>
                <button
                  v-if="product"
                  class="link edit-description"
                  @click="editingLore = 'template'"
                >
                  <Icon name="pencil" :size="14" />
                  {{ t('编辑展示描述') }}
                </button>
              </div>
              <div
                v-if="preview"
                class="game-tooltip lore-preview"
                role="group"
                :aria-label="t('描述预览')"
              >
                <RichText v-if="preview.name" :text="preview.name" />
                <div class="game-lore" v-for="(line, index) of preview.lines" :key="index">
                  <RichText :text="line" />
                </div>
              </div>
              <label
                v-if="preview && editor.presentation === 'inventory'"
                class="toggle-label tooltip-toggle"
              >
                <input v-model="editor.advancedTooltips" type="checkbox" class="switch" />
                {{ t('高级提示框') }}
              </label>
            </div>
            <label v-if="!product" class="prop-field">
              {{ t('展示数量') }}
              <input inputmode="numeric" :value="entry.amount" @change="amountChange" />
            </label>
          </template>
          <template v-if="g.id === 'contents'">
            <div v-for="(row, index) in contents" :key="row.key" class="product-line">
              <button
                class="row-link"
                @click="expand('contents', ['products', row.key])"
                :title="row.key + ' · ' + describe(row)"
              >
                <ItemArt
                  v-if="row.type === 'material'"
                  :item="editor.saved.get(row.reference) || material(row.reference)"
                />
                <OptionIcon v-else name="products" :size="20" />
                <span>{{ describe(row) }}</span>
                <b v-if="index && row.amount">× {{ row.amount }}</b>
                <Icon name="chevron-right" :size="14" />
              </button>
              <div v-if="!index" class="stepper">
                <button
                  class="icon-btn"
                  :disabled="!numeric || amount <= 1"
                  :aria-label="t('减少数量')"
                  @click="changeAmount(String(amount - 1))"
                >
                  <Icon name="minus" :size="16" />
                </button>
                <input
                  id="amount"
                  inputmode="numeric"
                  :aria-label="t('数量')"
                  :value="entry.amount"
                  @change="amountChange"
                />
                <button
                  class="icon-btn"
                  :disabled="!numeric"
                  :aria-label="t('增加数量')"
                  @click="changeAmount(String(amount + 1))"
                >
                  <Icon name="plus" :size="16" />
                </button>
              </div>
            </div>
          </template>
          <div v-if="g.id === 'prices'" class="trade-block">
            <div class="pair">
              <div class="prop-field" v-for="dir of dirs" :key="dir">
                <button
                  class="price-link"
                  :title="dir === 'buy' ? t('编辑全部购买价格') : t('编辑全部出售价格')"
                  @click="expand('prices', [], dir)"
                >
                  {{ dir === 'buy' ? t('购买价格') : t('出售价格') }}
                  <span v-if="prices[dir].multiple">({{ prices[dir].list.length }})</span>
                  <Icon name="chevron-right" :size="14" />
                </button>
                <template
                  v-if="
                    prices[dir].multiple ||
                    ['free', 'material', 'hook', 'match-item', 'shared-price'].includes(
                      prices[dir].type,
                    )
                  "
                >
                  <button
                    v-for="row of prices[dir].list"
                    :key="row.key"
                    class="money-summary"
                    :aria-current="currentPrice(dir, row)"
                    :title="row.key + ' · ' + row.currency"
                    @click="openPrice(dir, row)"
                  >
                    <span>{{ describe(row) }}</span>
                    <b v-if="row.amount">× {{ row.amount }}</b>
                  </button>
                </template>
                <span v-else class="money-field">
                  <OptionIcon :name="dir === 'buy' ? 'coin' : 'coins'" :size="20" />
                  <input
                    :aria-label="dir === 'buy' ? t('购买价格') : t('出售价格')"
                    inputmode="decimal"
                    :title="
                      prices[dir].enabled
                        ? prices[dir].amount || prices[dir].currency
                        : t('填写价格后启用')
                    "
                    :value="prices[dir].amount"
                    :placeholder="prices[dir].enabled ? t('继承') : t('未启用')"
                    @change="changePrice(dir, $event)"
                  />
                </span>
              </div>
            </div>
            <small v-if="priceIssue" class="danger-text">{{ priceIssue }}</small>
          </div>
          <div v-if="!product && g.id === 'rules'" class="trade-block">
            <label class="prop-field">
              <span>
                {{ t('点击动作{0}', action.count > 1 ? t(' · 首项') : '') }}
                <RequirementTags :needs="ruleRequirements(actionType)" />
              </span>
              <select class="tag-select" :value="actionType" @change="changeAction">
                <option value="">{{ t('无动作') }}</option>
                <option v-if="actionType && !actionNames[actionType]" :value="actionType">
                  {{ actionType }}
                </option>
                <option v-for="(label, type) of actionNames" :key="type" :value="type">
                  {{ label }}
                  <RequirementTags choice :needs="ruleRequirements(type)" />
                </option>
              </select>
            </label>
            <label v-if="actionField" class="prop-field">
              {{ types[actionType][2] }}
              <input
                :value="str(action.fields[actionField])"
                :list="targets.length ? 'action-targets' : undefined"
                @change="editAction"
              />
            </label>
            <datalist v-if="targets.length" id="action-targets">
              <option v-for="file in targets" :key="file.path" :value="fileId(file.path)">
                {{ file.name }}
              </option>
            </datalist>
          </div>
        </section>
      </template>
    </div>
  </aside>
  <ExpressionDialog
    v-if="editingLore && entry"
    :title="editingLore === 'item' ? t('编辑物品描述') : t('编辑展示描述')"
    :value="editingLore === 'item' ? lore : loreTemplate.value"
    :defaults="editingLore === 'template' ? loreTemplate.defaults : undefined"
    @save="saveDescription"
    @close="editingLore = undefined"
  >
    <template #preview="{ value }">
      <div v-for="(line, i) in previewDescription(value)" :key="i" class="game-lore">
        <RichText :text="line" />
      </div>
    </template>
  </ExpressionDialog>
</template>
