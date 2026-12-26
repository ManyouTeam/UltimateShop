<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, nextTick, ref, watch } from 'vue'
import { applyKeys, setApply, useApplyFields } from '../lib/apply.ts'
import ApplyFields from './ApplyFields.vue'
import { useWorkspace } from '../workspace.ts'
import { catalog } from '../lib/catalog.ts'
import { isSection, put, section, str, type NodePath } from '../lib/yaml.ts'
import { displayOf, append, valueAt, reorder, type Key } from '../lib/structure.ts'
import { conditionKey, describe, isItemField, logicKinds, type Field } from '../lib/schema.ts'
import { helpFor, recipeHelp } from '../lib/help.ts'
import { labelOf } from '../lib/labels.ts'
import { newKeyFor, recipes, ruleDescription, type Recipe } from '../lib/formats.ts'
import { targetsFor } from '../lib/formatTargets.ts'
import { removeEntry, writeLayout } from '../lib/edits.ts'
import { fileId } from '../lib/files.ts'
import { material } from '../lib/materials.ts'
import { plain } from '../lib/text.ts'
import HistoryControls from './HistoryControls.vue'
import Icon from './Icon.vue'
import OptionIcon from './OptionIcon.vue'
import RequirementTags from './RequirementTags.vue'
import { fieldRequirements } from '../lib/requirements.ts'
import FieldInput from './FieldInput.vue'
import FieldDialog from './FieldDialog.vue'
import ItemFormat from './ItemFormat.vue'
import EconomyFormat from './EconomyFormat.vue'
import { groupInfo, groupFor, productGroups, buttonGroups } from '../lib/entryGroups.ts'
import TradeLimits from './TradeLimits.vue'
import TradePrices from './TradePrices.vue'
import RuleFormat from './RuleFormat.vue'

const props = defineProps<{ embedded?: boolean }>()
const editor = useWorkspace()
const ctx = computed(() => editor.form)
const path = computed(() => ctx.value.path)
const kind = computed(() => ctx.value.kind)
const owner = computed(() => {
  const selected = editor.selected
  if (
    selected &&
    !selected.inherited &&
    ['product', 'button'].includes(selected.kind) &&
    selected.path.every((key, i) => path.value[i] === key)
  ) {
    return selected
  }
})
const baseDepth = computed(() => (props.embedded ? (owner.value?.path.length ?? 0) : 0))
const atEntry = computed(() => owner.value && path.value.length === owner.value.path.length)
const topic = computed(() => owner.value && editor.topic)
const scoped = computed(() => atEntry.value && topic.value)
const groups = computed(() => (owner.value?.kind === 'product' ? productGroups : buttonGroups))
const priceBack = computed(() => {
  if (!owner.value || topic.value !== 'prices') {
    return false
  }
  const relative = path.value.slice(owner.value.path.length)
  return relative.length === 1 || (relative.length === 2 && relative[0] !== 'prices')
})
const singleThing = computed(() => kind.value === 'thing' || kind.value === 'price')
const hasItem = computed(() => singleThing.value && editor.fieldKeys.some(isItemField))
const itemTab = computed(() => hasItem.value && editor.itemFormat)

function included(key: Key) {
  if (singleThing.value) {
    return isItemField(key) === itemTab.value
  }
  if (!scoped.value) return true
  return groupFor(String(key), editor.config, owner.value?.kind === 'product') === scoped.value
}

function specialized(key: Key) {
  if (applyPanel.value) {
    return applyKeys.some(field => key === field && (field !== 'cost' || kind.value === 'price'))
  }
  if (scoped.value === 'limits') {
    return /^(buy|sell)-(times|limits)-reset-(mode|time|time-format)$/.test(String(key))
  }
  return false
}

const applyPanel = computed(
  () => !itemTab.value && useApplyFields(kind.value, section(ctx.value.data)),
)
const applyMode = computed(() =>
  str(
    valueAt(editor.root, [...path.value.slice(0, -2), 'price-mode']),
    str(valueAt(editor.root, ['general-configs', 'price-mode']), 'ANY'),
  ),
)
const file = computed(() => fileId(editor.path))
const query = ref('')
const search = ref('')
const editing = ref<{ original?: Key; recipe?: Recipe }>()
const body = ref<HTMLElement>()
const priceFields = ref(false)
const showTools = computed(() => kind.value !== 'price' || itemTab.value || priceFields.value)
const count = computed(() => presets.value.length + missing.value.length)
const shown = ref<Key>()
const dragged = ref<number>()
const overToolbox = ref(false)
const pendingAdd = ref<Field | Recipe>()
const overConfigured = ref(false)

function startAdd(event: DragEvent, option: Field | Recipe) {
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData(
    'application/x-ultimateshop-option',
    'key' in option ? option.key : option.name,
  )
  pendingAdd.value = option
}

function cancelAdd() {
  pendingAdd.value = undefined
  overConfigured.value = false
}

function acceptAdd(event: DragEvent) {
  if (!pendingAdd.value || !event.dataTransfer) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
  overConfigured.value = true
}

function dropAdd(event: DragEvent) {
  const option = pendingAdd.value
  if (!option) return
  event.preventDefault()
  cancelAdd()
  if ('key' in option) {
    addField(option)
  } else {
    addRecipe(option)
  }
}

const active = ref<Key>()
const presets = computed(() =>
  recipes(ctx.value).map(recipe => ({
    ...recipe,
    note: recipeHelp(ctx.value, recipe),
    needs: fieldRequirements(ctx.value, '', recipe.value),
  })),
)
const missing = computed(() =>
  [...ctx.value.fields.values()]
    .filter(
      field =>
        included(field.key) &&
        !specialized(field.key) &&
        !Object.hasOwn(section(ctx.value.data), field.key),
    )
    .map(field => ({
      ...field,
      note: helpFor(ctx.value, field),
      needs: fieldRequirements(ctx.value, field.key, field.sample),
    })),
)
const term = computed(() => query.value.toLowerCase().trim())
const matches = computed(() =>
  missing.value.filter(
    f => !term.value || [f.title, f.key, f.note].join(' ').toLowerCase().includes(term.value),
  ),
)
const choices = computed(() =>
  presets.value.filter(
    f => !term.value || [f.name, f.detail, f.note].join(' ').toLowerCase().includes(term.value),
  ),
)
const shortcuts = computed(() =>
  atEntry.value || logicKinds.includes(kind.value) ? [] : targetsFor(ctx.value),
)
const sectionTitle = computed(() => {
  if (scoped.value) return groupInfo(scoped.value).title
  const k = kind.value
  if (k === 'item') return t('物品属性')
  if (k === 'display' || k === 'variants') return t('展示物品')
  if (k === 'component') return t('Paper 组件')
  if (k === 'thing' || k === 'things') return t('商品内容')
  if (k === 'prices') return ctx.value.names.at(-1) || t('交易价格')
  if (k === 'price') return ctx.value.path.length ? t('编辑价格') : t('共享价格')
  if (k === 'action') return t('动作设置')
  if (['actions', 'customClick'].includes(k)) return t('动作列表')
  if (k === 'condition') return t('条件设置')
  if (['conditions', 'conditionGroups'].includes(k)) return t('条件组')
  if (k === 'consumeEffect') return t('使用后触发的效果')
  if (k === 'attribute') return t('属性修饰符')
  if (k === 'fireworkEffect') return t('烟花效果')
  if (k === 'product') return t('商品配置')
  if (k === 'button') return t('按钮配置')
  return ctx.value.names.at(-1) || ctx.value.scope.title
})
const headerIcon = computed(() => {
  if (scoped.value) return groupInfo(scoped.value).icon
  if (kind.value === 'conditions' || kind.value === 'conditionGroups') return 'branch'
  if (kind.value === 'actions' || kind.value === 'customClick') return 'bolt'
  return path.value.length ? str(path.value.at(-1), kind.value) : ctx.value.scope.id
})
const customLabel = computed(() =>
  Array.isArray(ctx.value.data) ? t('自定义列表项') : t('自定义字段'),
)
const rows = computed(() =>
  editor.fieldKeys
    .map((key, index) => {
      const value = valueAt(ctx.value.data, [key])
      const field = describe(ctx.value, key, value)
      const compound = isSection(value) || Array.isArray(value)
      const object = section(value)
      const info =
        ['actions', 'conditions', 'customClick'].includes(kind.value) && compound && object.type
          ? ruleDescription(value, kind.value === 'conditions')
          : undefined
      const display = displayOf(value)
      const item = display ? str(display.material) : ''
      const label = item ? plain(str(display?.name)) || material(item).name : ''
      const icon =
        info?.icon ||
        (object['economy-plugin'] || object['economy-type'] || object['shared-price']
          ? 'coin'
          : field.key)
      const details = info
        ? info.detail
        : label ||
          str(
            object['economy-plugin'] ??
              object['economy-type'] ??
              object['shared-price'] ??
              object['hook-item'],
          )
      const title =
        info?.title ||
        (details && ['things', 'prices', 'products', 'buttons', 'variants'].includes(kind.value)
          ? details
          : field.title)
      const count = compound ? Object.keys(value).length : 0
      const amount = str(object.amount)
      const note = info ? '' : helpFor(ctx.value, field, value)
      const needs = fieldRequirements(ctx.value, field.key, value)
      return {
        value,
        field,
        note,
        compound,
        key,
        index,
        icon,
        details,
        title,
        count,
        amount,
        info,
        needs,
      }
    })
    .filter(row => included(row.key) && !specialized(row.key)),
)
const results = computed(() => {
  const term = search.value.trim().toLowerCase()
  const result: { at: NodePath; key: Key; title: string }[] = []

  function find(data: unknown, at: NodePath) {
    if (!data || typeof data !== 'object') return
    for (const [name, value] of Object.entries(data)) {
      if (result.length >= 120) {
        break
      }
      const key = Array.isArray(data) ? Number(name) : name
      const title = labelOf(name)
      if (
        [...at, name, title, name === 'password' ? '' : str(value)]
          .join(' ')
          .toLowerCase()
          .includes(term)
      ) {
        result.push({ at, key, title })
      } else if (typeof value === 'object') {
        find(value, [...at, key])
      }
    }
  }

  if (term) {
    find(editor.root, [])
  }
  return result
})

watch(
  () => JSON.stringify([editor.path, path.value, scoped.value, itemTab.value]),
  () => {
    cancelAdd()
    cancelMove()
    query.value = ''
    priceFields.value = false
    search.value = ''
    shown.value = undefined
    active.value = undefined
    if (body.value) {
      body.value.scrollTop = 0
    }
  },
)

async function highlight(key: Key) {
  if (singleThing.value) {
    editor.itemFormat = isItemField(key)
  }
  await nextTick()
  active.value = key
  const index = editor.fieldKeys.indexOf(key)
  const row =
    body.value?.querySelector<HTMLElement>('[data-row="' + index + '"]') ??
    body.value?.querySelector<HTMLElement>('[data-apply="' + CSS.escape(String(key)) + '"]')
  const panel = row?.closest('details')
  if (panel) {
    panel.open = true
  }
  row?.scrollIntoView({ block: 'nearest' })
  if (row?.matches('input')) {
    row.focus({ preventScroll: true })
  } else {
    row?.querySelector<HTMLElement>('input,textarea,select')?.focus({ preventScroll: true })
  }
}

function jump(at: NodePath, key: Key) {
  search.value = ''
  const target = [...at, key]
  if (typeof valueAt(editor.root, target) === 'object' && valueAt(editor.root, target) != null) {
    editor.openForm(target)
  } else {
    editor.openForm(at)
    highlight(key)
  }
}

function addField(field: Field) {
  const value = field.sample
  if (isSection(value) && /(?:^|-)(?:actions|conditions)$/.test(field.key)) {
    return editor.openRules([...path.value, field.key])
  }
  if (!editor.mutate(doc => append(doc, path.value, field.key, value))) return
  query.value = ''
  jump(path.value, field.key)
}

function addRecipe(recipe: Recipe) {
  const canAuto =
    ['actions', 'conditions', 'customClick', 'prices', 'things', 'consumeEffects'].includes(
      kind.value,
    ) || Array.isArray(ctx.value.data)
  if (!canAuto) {
    editing.value = { recipe }
    return
  }
  const key = newKeyFor(ctx.value, recipe)
  if (
    !editor.mutate(doc => {
      if (kind.value === 'layout' && editor.inv) {
        if (editor.inv.layout.length >= 54) {
          throw new Error(t('最多 6 行。'))
        }
        writeLayout(doc, editor.inv, [...editor.inv.layout, ...Array(9).fill('0')])
      } else if (Array.isArray(ctx.value.data) && ['conditions', 'actions'].includes(kind.value)) {
        if (ctx.value.data.length) {
          throw new Error(t('插件按 ID 读取规则，请先将列表转换为配置节。'))
        }
        put(doc, path.value, { 1: recipe.value })
      } else {
        append(doc, path.value, key, recipe.value)
      }
    })
  ) {
    return
  }
  query.value = ''
  jump(
    path.value,
    typeof key === 'number' && ['conditions', 'actions'].includes(kind.value) ? '1' : key,
  )
}

function deleteField(key: Key, name: string) {
  const here = path.value
  const dest = [...here, key]
  const inv = editor.inv
  const entry =
    kind.value === 'products'
      ? inv?.products.get(String(key))
      : kind.value === 'buttons'
        ? inv?.buttons.get(String(key))
        : undefined
  const linked =
    entry && entry.path.join('.') === dest.join('.') && inv?.layout.some(id => id === entry.id)
  editor.ask(
    t('移除「{0}」？', name),
    t(
      '{0}将移除该字段及其子项，可通过撤销恢复。',
      linked ? t('布局中对应的固定槽位也会清空。') : '',
    ),
    t('移除字段'),
    () => {
      editor.mutate(doc => {
        if (inv && entry && linked) {
          const slots = inv.slots(0).filter(slot => slot.token === entry.id)
          if (slots.length > 1) {
            const empty = ['0', '-', '_', ' '].find(
              s => !inv.buttons.has(s) && !inv.products.has(s) && !inv.markers.includes(s),
            )
            if (!empty) {
              throw new Error(t('请先在布局中移除对应槽位。'))
            }
            writeLayout(
              doc,
              inv,
              inv.layout.map(token => (token === entry.id ? empty : token)),
            )
            put(doc, dest, undefined)
          } else {
            removeEntry(doc, inv, entry, slots[0])
          }
        } else if (kind.value === 'layout' && inv) {
          if (inv.layout.length <= 9) {
            throw new Error(t('至少保留一行。'))
          }
          const layout = inv.layout.slice()
          layout.splice(Number(key) * 9, 9)
          writeLayout(doc, inv, layout)
        } else {
          put(doc, dest, undefined)
        }
      })
    },
  )
}

function startMove(event: DragEvent, index: number) {
  if (!event.dataTransfer) {
    return
  }
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('application/x-ultimateshop-field', String(index))
  dragged.value = index
}

function cancelMove() {
  dragged.value = undefined
  overToolbox.value = false
}

function acceptRemoval(event: DragEvent) {
  if (dragged.value === undefined || !event.dataTransfer) {
    return
  }
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  overToolbox.value = true
}

function dropRemoval(event: DragEvent) {
  const row = rows.value.find(r => r.index === dragged.value)
  if (!row) {
    return
  }
  event.preventDefault()
  cancelMove()
  deleteField(row.key, row.title)
}

function move(from: number, to: number) {
  if (from !== to) {
    editor.mutate(doc => reorder(doc, path.value, from, to))
  }
  cancelMove()
}

function editCondition(key: Key) {
  const name = String(path.value.at(-1))
  const group =
    kind.value === 'limits'
      ? name + '-conditions'
      : kind.value === 'values'
        ? ctx.value.scope.id === 'conditional'
          ? 'conditions'
          : 'value-conditions'
        : conditionKey(editor.config, name)
  const at = [...path.value.slice(0, -1), group, key]
  editor.openRules(at)
}

function back() {
  if (priceBack.value) {
    editor.openGroup('prices')
  } else if (path.value.length > baseDepth.value) {
    editor.openForm(path.value.slice(0, -1))
  } else {
    editor.collapse()
  }
}

function openSelected() {
  editor.openEntry()
}
</script>

<template>
  <section class="panel form-editor" :class="{ embedded }">
    <button v-if="embedded" class="collapse" @click="editor.collapse()">
      <span class="btn gold">
        <Icon name="chevron-down" :size="18" />
        {{ t('收起') }}
      </span>
    </button>
    <div class="panel-heading form-head">
      <div class="form-title">
        <OptionIcon :name="headerIcon" :size="26" />
        <h2 :title="sectionTitle">{{ sectionTitle }}</h2>
        <button
          v-if="!embedded"
          class="icon-btn"
          :aria-label="t('管理配置文件')"
          :title="t('管理配置文件')"
          @click="editor.modal = 'manage'"
        >
          <Icon name="pencil" :size="18" />
        </button>
      </div>
      <div class="form-actions">
        <label v-if="!embedded" class="search-field">
          <Icon name="search" :size="16" />
          <input
            type="search"
            :placeholder="t('搜索整个文件…')"
            v-model="search"
            :aria-label="t('搜索整个文件')"
            @keydown.esc="search = ''"
          />
        </label>
        <HistoryControls />
        <button v-if="!embedded" class="btn" @click="editor.newConfig()">
          <Icon name="plus" :size="17" />
          {{ t('新建配置') }}
        </button>
      </div>
    </div>
    <div class="form-search-results scroll" v-if="search.trim()">
      <button v-for="r of results" :key="JSON.stringify([r.at, r.key])" @click="jump(r.at, r.key)">
        <strong>{{ r.title }}</strong>
        <small>{{ [...r.at, r.key].join(' › ') }}</small>
      </button>
      <p v-if="!results.length" class="muted">{{ t('没有匹配项。') }}</p>
    </div>
    <nav class="form-path" :aria-label="t('配置路径')">
      <button v-if="path.length > baseDepth" class="btn back-btn" @click="back">
        <Icon name="chevron-left" :size="17" />
        {{ priceBack ? t('返回价格列表') : t('返回上一级') }}
      </button>
      <div class="crumbs scroll">
        <button v-if="!baseDepth" @click="editor.openForm()" :title="editor.path">
          {{ file }}.yml
        </button>
        <template v-for="(part, i) of ctx.names" :key="i">
          <template v-if="i + 1 >= baseDepth">
            <Icon v-if="i + 1 > baseDepth" name="chevron-right" :size="14" />
            <button :title="String(path[i])" @click="editor.openForm(path.slice(0, i + 1))">
              {{ part }}
            </button>
          </template>
        </template>
      </div>
      <button v-if="!path.length && editor.selected" class="link" @click="openSelected">
        {{ t('当前{0}', editor.selected.kind === 'product' ? t('商品') : t('按钮')) }}
      </button>
    </nav>
    <nav v-if="owner && !embedded" class="group-tabs scroll" :aria-label="t('配置分组')">
      <button :aria-pressed="!topic" @click="editor.openGroup(undefined)">{{ t('全部') }}</button>
      <button v-for="g of groups" :key="g" :aria-pressed="topic === g" @click="editor.openGroup(g)">
        <OptionIcon :name="groupInfo(g).icon" :size="18" />
        {{ groupInfo(g).title }}
      </button>
    </nav>
    <nav v-if="hasItem" class="group-tabs scroll" :aria-label="sectionTitle">
      <button :aria-pressed="!itemTab" @click="editor.itemFormat = false">
        <OptionIcon :name="kind === 'price' ? 'coins' : 'products'" :size="18" />
        {{ t('交易规则') }}
      </button>
      <button :aria-pressed="itemTab" @click="editor.itemFormat = true">
        <OptionIcon name="display-item" :size="18" />
        {{ t('物品属性') }} · ItemFormat
      </button>
    </nav>
    <p v-if="editor.inheritedPrice" class="notice">
      {{
        t(
          '当前沿用 {0}。单独编辑会为此商品创建独立的{1}。',
          (editor.inheritedPrice.inherited ? 'general-configs.' : '') +
            editor.inheritedPrice.actual,
          editor.inheritedPrice.group === 'buy-prices' ? t('购买价格') : t('出售价格'),
        )
      }}
    </p>
    <p v-if="editor.error" class="notice bad">{{ t('布局暂不可用：{0}', editor.error) }}</p>
    <div class="form-fields scroll" ref="body">
      <TradePrices v-if="scoped === 'prices'" />
      <TradeLimits v-if="scoped === 'limits'" />
      <ItemFormat v-if="itemTab || ['item', 'display', 'component'].includes(kind)" />
      <EconomyFormat v-else-if="singleThing || ['things', 'prices'].includes(kind)" />
      <RuleFormat v-if="logicKinds.includes(kind)" />
      <div class="format-panel" v-if="shortcuts.length">
        <div class="shortcuts">
          <button v-for="s of shortcuts" :key="s.name" @click="editor.openTarget(s)">
            <OptionIcon :name="String(s.path.at(-1))" :size="20" />
            {{ s.name }}
            <Icon name="plus" :size="13" v-if="!s.exists" />
          </button>
        </div>
      </div>
      <div class="format-panel" v-if="kind === 'variants'">
        <strong>{{ t('按条件切换展示物品') }}</strong>
        <small>{{ t('为每种外观设置同名条件组。没有符合条件的外观时，显示默认外观。') }}</small>
      </div>
      <div v-if="kind === 'layout' && editor.inv" class="format-panel row-spread">
        <button class="link" @click="editor.switchMode('visual')">
          <Icon name="grid-3x3" />
          {{ t('打开 {0} 格布局', editor.inv.layout.length) }}
        </button>
        <small>{{ t('多字符 ID 需用反引号包围，动态候选项用 || 分隔。') }}</small>
      </div>
      <section
        v-if="scoped !== 'prices'"
        class="configured"
        :class="{ accepting: pendingAdd, 'drop-active': overConfigured }"
        @dragover="acceptAdd"
        @dragleave="overConfigured = false"
        @drop="dropAdd"
      >
        <div class="configured-head">
          <h3>
            {{ scoped === 'limits' ? t('其他已配置项') : t('已配置') }}
            <span>{{ rows.length }}</span>
          </h3>
          <Icon v-if="pendingAdd" name="plus" :size="18" />
        </div>
        <div
          v-for="(r, position) of rows"
          :key="JSON.stringify([path, r.key])"
          :data-row="r.index"
          class="config-row"
          :class="{
            compound: r.compound,
            active: active === r.key,
            rule: !!r.info,
            dragging: dragged === r.index,
          }"
          @dragover.prevent
          @drop.prevent="dragged !== undefined && move(dragged, r.index)"
        >
          <button
            class="move-handle"
            draggable="true"
            :title="t('拖动排序，或用方向键移动 {0}', r.title)"
            :aria-label="t('排序 {0}', r.title)"
            @dragstart="startMove($event, r.index)"
            @dragend="cancelMove"
            @keydown.up.prevent="position && move(r.index, rows[position - 1].index)"
            @keydown.down.prevent="rows[position + 1] && move(r.index, rows[position + 1].index)"
            @click="shown = shown === r.key ? undefined : r.key"
          >
            ⠿
          </button>
          <component
            :is="r.compound ? 'button' : 'div'"
            class="field-name"
            :title="String(r.key)"
            @click="r.compound && editor.openForm([...path, r.key])"
          >
            <OptionIcon :name="r.icon" :type="r.field.type || typeof r.value" :size="22" />
            <span class="field-name-text">
              <strong>
                {{ r.title }}
                <RequirementTags :needs="r.needs" />
              </strong>
              <small v-if="r.info">
                {{ r.key }} · {{ str(section(r.value).type) }} {{ r.details }}
              </small>
              <small v-else-if="kind === 'enchants' && catalog.vanilla.enchantment[String(r.key)]">
                {{ catalog.vanilla.enchantment[String(r.key)] }}
              </small>
              <small v-else-if="r.title !== String(r.key) && typeof r.key === 'string'">
                {{ r.key }}
              </small>
            </span>
            <span class="field-detail" v-if="r.compound">
              <template v-if="r.info">
                <span v-if="r.info.nested[0]">{{ t('{0} 动作', r.info.nested[0]) }}</span>
                <span v-if="r.info.nested[1]">{{ t('{0} 条件', r.info.nested[1]) }}</span>
              </template>
              <template v-else-if="r.amount && ['things', 'prices'].includes(kind)">
                × {{ r.amount }}
              </template>
              <template v-else>{{ t('{0} 项', r.count) }}</template>
              <Icon name="chevron-right" :size="17" />
            </span>
          </component>
          <FieldInput v-if="!r.compound" :field-key="r.key" :field="r.field" :value="r.value" />
          <div class="field-actions">
            <button
              class="icon-btn"
              v-if="
                ['variants', 'limits', 'values', 'things', 'prices'].includes(kind) &&
                r.key !== 'global'
              "
              :aria-label="t('编辑条件 {0}', r.title)"
              :title="t('编辑同名条件组')"
              @click="editCondition(r.key)"
            >
              <OptionIcon name="branch" :size="18" />
            </button>
            <button
              class="icon-btn"
              :aria-label="t('管理 {0}', r.title)"
              :title="t('管理 {0}', r.title)"
              :aria-expanded="shown === r.key"
              @click="shown = shown === r.key ? undefined : r.key"
            >
              <Icon name="settings-cog" :size="17" />
            </button>
            <button
              class="icon-btn danger-text"
              :aria-label="t('移除字段') + ' · ' + r.title"
              :title="t('移除字段')"
              @click="deleteField(r.key, r.title)"
            >
              <Icon name="trash" :size="16" />
            </button>
          </div>
          <small v-if="r.note" class="field-note">{{ r.note }}</small>
          <div class="row-settings" v-if="shown === r.key">
            <div class="inline-actions">
              <button
                class="link"
                :disabled="!position"
                @click="move(r.index, rows[position - 1].index)"
              >
                {{ t('上移') }}
              </button>
              <button
                class="link"
                :disabled="position + 1 === rows.length"
                @click="move(r.index, rows[position + 1].index)"
              >
                {{ t('下移') }}
              </button>
              <button class="link" @click="editing = { original: r.key }">
                {{ t('修改 / 复制') }}
              </button>
            </div>
          </div>
        </div>
        <details
          v-if="applyPanel"
          class="apply-panel"
          :key="JSON.stringify(path)"
          :open="kind !== 'price' || applyKeys.some(key => section(ctx.data)[key] != null)"
        >
          <summary>{{ t('适用次数') }}</summary>
          <ApplyFields
            :data="section(ctx.data)"
            :price="kind === 'price'"
            :mode="applyMode"
            @change="
              (key, next) => editor.mutate(doc => setApply(doc, path, key, next, kind === 'price'))
            "
          />
        </details>
      </section>
      <section
        v-if="scoped !== 'prices'"
        class="toolbox"
        :class="{ removing: dragged !== undefined, 'drop-active': overToolbox }"
        @dragover="acceptRemoval"
        @dragleave="overToolbox = false"
        @drop="dropRemoval"
        @dragend="cancelAdd"
      >
        <div class="tool-head">
          <button
            v-if="kind === 'price' && !itemTab"
            class="link add-inline"
            :aria-expanded="priceFields"
            @click="priceFields = !priceFields"
          >
            <Icon :name="priceFields ? 'chevron-down' : 'plus'" :size="16" />
            {{ t('添加字段') }}
          </button>
          <h3 v-else>
            {{ t('未配置') }}
            <span>{{ term ? matches.length + choices.length + ' / ' : '' }}{{ count }}</span>
          </h3>
          <span v-if="dragged !== undefined" class="remove-hint">
            <Icon name="trash" :size="16" />
            {{ t('拖到这里移除') }}
          </span>
          <button v-else class="link add-inline" :aria-label="customLabel" @click="editing = {}">
            {{ customLabel }}
            <Icon name="plus" :size="14" />
          </button>
        </div>
        <label class="search-field" v-if="showTools && (count > 5 || query)">
          <Icon name="search" :size="16" />
          <input
            type="search"
            v-model="query"
            :placeholder="t('搜索名称、键名或用途…')"
            :aria-label="t('筛选可添加字段')"
          />
        </label>
        <div class="tool-items" v-if="showTools">
          <button
            v-for="option in choices"
            :key="option.name"
            class="tool"
            :aria-label="
              option.name.startsWith(t('添加{0}', '')) ? option.name : t('添加{0}', option.name)
            "
            @click="addRecipe(option)"
          >
            <span
              draggable="true"
              class="move-handle"
              aria-hidden="true"
              :title="t('拖动至已配置区域添加')"
              @dragstart="startAdd($event, option)"
            >
              ⠿
            </span>
            <OptionIcon :name="option.icon" />
            <span>
              {{ option.name }}
              <RequirementTags :needs="option.needs" />
              <small v-if="option.detail">{{ option.detail }}</small>
              <span class="choice-note" v-if="option.note">{{ option.note }}</span>
            </span>
            <Icon name="plus" :size="15" />
          </button>
          <button
            v-for="option in matches"
            :key="option.key"
            :title="option.key"
            class="tool"
            :aria-label="t('添加 {0}', option.key)"
            @click="addField(option)"
          >
            <span
              draggable="true"
              class="move-handle"
              aria-hidden="true"
              :title="t('拖动至已配置区域添加')"
              @dragstart="startAdd($event, option)"
            >
              ⠿
            </span>
            <OptionIcon :name="option.key" :type="option.type || typeof option.sample" />
            <span>
              {{ option.title }}
              <RequirementTags :needs="option.needs" />
              <small v-if="option.title !== option.key">{{ option.key }}</small>
              <span class="choice-note" v-if="option.note">{{ option.note }}</span>
            </span>
            <Icon name="plus" :size="15" />
          </button>
          <p v-if="term && !matches.length && !choices.length" class="muted">
            {{ t('没有匹配项。') }}
          </p>
        </div>
      </section>
    </div>
    <FieldDialog v-if="editing" v-bind="editing" @close="editing = undefined" />
  </section>
</template>
