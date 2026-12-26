<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, nextTick, onMounted, ref } from 'vue'
import { calculate, functions, variables } from '../lib/calculator.ts'
import { useWorkspace } from '../workspace.ts'
import { fileId, messageOf } from '../lib/files.ts'
import { scopeOf } from '../lib/catalog.ts'
import { child } from '../lib/yaml.ts'
import { decorations, legacyColors, plain } from '../lib/text.ts'
import { parseLoreLine, formatLoreLine, type LoreCondition } from '../lib/game.ts'
import LoreConditions from './LoreConditions.vue'
import DialogShell from './DialogShell.vue'
import Icon from './Icon.vue'
import RichText from './RichText.vue'

const props = defineProps<{
  value: string
  math?: boolean
  title?: string
  conditional?: boolean
  defaults?: { text: string; source: string; local: boolean }
}>()
const emit = defineEmits<{ close: []; save: [value: string, reset?: boolean] }>()
const editor = useWorkspace()
const input = ref<HTMLTextAreaElement>()
const value = ref(props.value)
const visual = ref(!!props.defaults || !!props.conditional)
const lines = computed(() => value.value.split('\n'))
const selected = ref(0)
const lineList = ref<HTMLElement>()
const current = computed(() => parseLoreLine(lines.value[selected.value] ?? ''))
const conditions = computed({
  get: () => current.value.conditions,
  set: (next: LoreCondition[]) => replaceLine(current.value.text, next),
})
const content = computed({
  get: () => (visual.value ? current.value.text : value.value),
  set: (text: string) => {
    if (visual.value) {
      replaceLine(text, conditions.value)
    } else {
      value.value = text
    }
  },
})
const restored = ref(false)
const inheriting = computed(() => {
  const defaults = props.defaults
  if (!defaults) {
    return false
  }
  if (value.value === props.value && !restored.value) {
    return !defaults.local
  }
  return !value.value || value.value === defaults.text
})

const mini = ref(/<[/#a-z]/i.test(props.value))
const color = ref('#ffcc66')
const query = ref('')
const keys = computed(() => variables(value.value))
const tests = ref<Record<string, number>>({})
const result = computed(() => {
  try {
    const sample = Object.fromEntries(keys.value.map(k => [k, tests.value[k] ?? 1]))
    const raw = calculate(value.value, sample)
    const scale = Math.max(0, Math.min(15, Number(child(editor.config, 'math').scale ?? 2) || 0))
    return { text: String(Number(raw.toFixed(scale))), ok: true }
  } catch (e) {
    return { text: messageOf(e), ok: false }
  }
})
const operators = [
  '+',
  '−',
  '×',
  '÷',
  '^',
  '%',
  '( )',
  '>',
  '<',
  '>=',
  '<=',
  '==',
  '!=',
  '&&',
  '||',
  '!',
]
const placeholders = computed(() => {
  const known = [
    'amount',
    'player',
    'shop',
    'shop-name',
    'shop-menu',
    'product',
    'status',
    'item',
    'item-name',
    'menu',
    'price',
    'times',
    'limit',
    'refresh',
    'next',
    'buy-price',
    'sell-price',
    'buy-click',
    'sell-click',
    'sell-unit-income',
    'stock',
    'id',
    'owner',
    'usage',
    'multiplier',
  ]
  for (const side of ['buy', 'sell']) {
    for (const target of ['player', 'server']) {
      for (const kind of ['times', 'total', 'limit', 'refresh', 'next']) {
        known.push([side, kind, target].join('-'))
      }
      known.push('last-' + side + '-' + target, 'last-' + side + '-reset-' + target)
    }
  }
  const project = editor.files
    .filter(f => ['random', 'conditional', 'custom'].includes(scopeOf(f.path).id))
    .map(f => scopeOf(f.path).id + '_' + fileId(f.path))
  return [...project, ...known]
    .map(k => '{' + k + '}')
    .concat([
      '%vault_eco_balance%',
      '%player_name%',
      '%player_level%',
      '{math_10+50}',
      '{cron_"0 0 0 ? * MON"}',
    ])
    .filter(k => k.toLowerCase().includes(query.value.toLowerCase().trim()))
})

function replaceLine(text: string, symbols: LoreCondition[]) {
  const next = lines.value.slice()
  next[selected.value] = formatLoreLine(text, symbols)
  value.value = next.join('\n')
  if (text.includes('\n')) {
    selectLine(selected.value + text.split('\n').length - 1)
  }
}

async function selectLine(index: number) {
  selected.value = Math.max(0, Math.min(index, lines.value.length - 1))
  await nextTick()
  lineList.value?.children[selected.value]?.scrollIntoView({ block: 'nearest' })
  showStart()
}

function editRows(action: 'add' | 'remove' | 'up' | 'down') {
  const next = lines.value.slice()
  let index = selected.value
  if (action === 'add') {
    next.splice(++index, 0, '')
  } else if (action === 'remove') {
    next.splice(index, 1)
  } else {
    const [row] = next.splice(index, 1)
    index += action === 'up' ? -1 : 1
    next.splice(index, 0, row)
  }
  value.value = next.join('\n')
  selectLine(index)
}

async function switchMode(toVisual: boolean) {
  if (visual.value === toVisual) {
    return
  }
  const area = input.value!
  visual.value = toVisual
  if (toVisual) {
    selectLine(value.value.slice(0, area.selectionStart).split('\n').length - 1)
  } else {
    const start = lines.value
      .slice(0, selected.value)
      .reduce((sum, line) => sum + line.length + 1, 0)
    await nextTick()
    area.focus()
    area.setSelectionRange(start, start)
    area.scrollTop = Math.max(0, selected.value - 2) * parseFloat(getComputedStyle(area).lineHeight)
  }
}

function showStart() {
  if (props.defaults && input.value) {
    input.value.focus()
    input.value.setSelectionRange(0, 0)
    input.value.scrollTop = 0
  }
}
onMounted(() => {
  if (props.defaults) {
    selectLine(lines.value.findIndex(line => parseLoreLine(line).text.trim()))
  }
})

async function restoreDefault() {
  value.value = props.defaults!.text
  restored.value = true
  await selectLine(
    visual.value ? lines.value.findIndex(line => parseLoreLine(line).text.trim()) : 0,
  )
}

async function insert(prefix: string, suffix = '') {
  const area = input.value!
  const { selectionStart: a, selectionEnd: b } = area
  content.value =
    content.value.slice(0, a) + prefix + content.value.slice(a, b) + suffix + content.value.slice(b)
  await nextTick()
  area.focus()
  area.setSelectionRange(a + prefix.length, b + prefix.length)
}

function format(legacy: string, tag: string) {
  const selected = input.value?.selectionStart !== input.value?.selectionEnd
  insert(
    mini.value ? '<' + tag + '>' : '&' + legacy,
    mini.value && selected ? '</' + tag + '>' : '',
  )
}

function addColor(index?: number) {
  const hex = index === undefined ? color.value : legacyColors[index]
  format(index === undefined ? hex : index.toString(16), hex)
}

function op(s: string) {
  if (s === '( )') {
    insert('(', ')')
  } else {
    insert(' ' + s.replace('−', '-').replace('×', '*').replace('÷', '/') + ' ')
  }
}
</script>

<template>
  <DialogShell
    :title="
      $slots.preview && title
        ? title
        : (math ? t('数学计算') : t('颜色与占位符')) + (title ? ' · ' + title : '')
    "
    wide
    @close="emit('close')"
  >
    <template v-if="defaults || conditional" #tools>
      <div class="lore-mode">
        <button :aria-pressed="visual" @click="switchMode(true)">{{ t('可视化') }}</button>
        <button :aria-pressed="!visual" @click="switchMode(false)">{{ t('源码') }}</button>
      </div>
    </template>
    <div class="form-stack">
      <div v-if="defaults" class="row-spread template-source">
        <span>{{ inheriting ? t('继承自 {0}', defaults.source) : t('仅对当前商品生效') }}</span>
        <button
          class="link"
          :disabled="inheriting && value === defaults.text"
          @click="restoreDefault"
        >
          {{ t('恢复默认') }}
        </button>
      </div>
      <div :class="{ 'lore-layout': visual && defaults }">
        <div v-if="visual && defaults" class="lore-list">
          <div ref="lineList" class="scroll lore-rows">
            <button
              v-for="(line, i) in lines"
              :key="i"
              :aria-pressed="i === selected"
              @click="selectLine(i)"
            >
              <small>{{ i + 1 }}</small>
              <span>{{ plain(parseLoreLine(line).text) || t('空行') }}</span>
            </button>
          </div>
          <div class="row-actions">
            <button class="link" @click="editRows('add')">
              <Icon name="plus" :size="14" />
              {{ t('插入行') }}
            </button>
            <button
              class="icon-btn"
              :title="t('上移')"
              :aria-label="t('上移')"
              :disabled="!selected"
              @click="editRows('up')"
            >
              ↑
            </button>
            <button
              class="icon-btn"
              :title="t('下移')"
              :aria-label="t('下移')"
              :disabled="selected === lines.length - 1"
              @click="editRows('down')"
            >
              ↓
            </button>
            <button
              class="icon-btn"
              :title="t('移除')"
              :aria-label="t('移除')"
              @click="editRows('remove')"
            >
              <Icon name="trash" :size="16" />
            </button>
          </div>
        </div>
        <div class="line-editor">
          <textarea
            ref="input"
            class="expression"
            :aria-label="math ? t('计算表达式') : t('富文本内容')"
            autofocus
            spellcheck="false"
            :rows="visual ? 2 : defaults ? 8 : 3"
            v-model="content"
          />
          <LoreConditions v-if="visual" v-model="conditions" />
          <small v-else-if="defaults || conditional" class="template-help">
            {{ t('行首的 @a 表示可购买时显示，@b 表示可出售时显示。') }}
          </small>
        </div>
      </div>
      <template v-if="math">
        <div class="operations">
          <button v-for="key in operators" :key="key" @click="op(key)">{{ key }}</button>
        </div>
        <div class="operations">
          <button v-for="fn in functions" :key="fn" @click="insert(fn + '(', ')')">{{ fn }}</button>
        </div>
        <div class="test-values" v-if="keys.length">
          <label v-for="key in keys" :key="key">
            {{ key }}
            <input
              type="number"
              :value="tests[key] ?? 1"
              @input="tests[key] = ($event.target as HTMLInputElement).valueAsNumber"
            />
          </label>
        </div>
        <div class="estimate" :class="{ ok: result.ok }">
          <Icon name="sliders-horizontal" />
          {{ result.ok ? t('试算结果：') : '' }}{{ result.text }}
        </div>
        <small>
          {{
            t(
              '测试值仅用于本次试算。实际取值和计算精度由服务器决定。多参数函数需启用 math.enable-function。',
            )
          }}
        </small>
      </template>
      <template v-else>
        <div class="color-bar">
          <button
            v-for="(hex, i) in legacyColors"
            :key="hex"
            :style="{ background: hex }"
            :aria-label="t('颜色 &{0}', i.toString(16))"
            @click="addColor(i)"
          />
          <input type="color" v-model="color" :aria-label="t('自定义颜色')" />
          <button class="link" @click="addColor()">{{ color }}</button>
        </div>
        <div class="operations">
          <button v-for="d in decorations" :key="d.tag" @click="format(d.code, d.tag)">
            {{ t(d.label) }}
          </button>
          <button @click="insert(mini ? '<reset>' : '&r')">{{ t('重置') }}</button>
          <label class="toggle-label">
            MiniMessage
            <input v-model="mini" type="checkbox" class="switch" />
          </label>
        </div>
        <div class="rich-preview" :class="{ 'template-preview': $slots.preview }">
          <slot name="preview" :value="value">
            <RichText :text="conditional ? parseLoreLine(value).text : value" />
          </slot>
        </div>
      </template>
      <div class="row-spread">
        <strong>{{ t('插入占位符') }}</strong>
        <input
          type="search"
          v-model="query"
          :placeholder="t('筛选占位符')"
          :aria-label="t('筛选占位符')"
        />
      </div>
      <div class="operations scroll variables">
        <button v-for="name in placeholders" :key="name" @click="insert(name)">{{ name }}</button>
        <small v-if="!placeholders.length">{{ t('无匹配项。可直接输入占位符。') }}</small>
      </div>
    </div>
    <template #footer>
      <button class="btn" @click="emit('close')">{{ t('取消') }}</button>
      <button class="btn purple" @click="emit('save', value, !!defaults?.local && inheriting)">
        {{ defaults ? t('应用') : t('应用{0}', math ? t('公式') : t('文本')) }}
      </button>
    </template>
  </DialogShell>
</template>

<style scoped>
.lore-mode,
.row-actions,
.row-actions .link,
.lore-rows button {
  display: flex;
  align-items: center;
  gap: 5px;
}
.lore-mode,
.lore-list {
  background: var(--well);
  border: 1px solid var(--line);
  border-radius: 5px;
  min-width: 0;
}
.lore-mode {
  padding: 3px;
  gap: 2px;
  flex: none;
}
.lore-mode button,
.lore-rows button {
  color: var(--soft);
  font-size: 14px;
  border-radius: 3px;
  padding: 5px 9px;
}
.lore-mode button:hover,
.lore-rows button:hover {
  background: #373451;
}
.lore-mode button[aria-pressed='true'],
.lore-rows button[aria-pressed='true'] {
  color: white;
  background: #514378;
  box-shadow: inset 0 0 0 1px #9879d4;
}
.lore-layout {
  display: grid;
  grid-template-columns: minmax(190px, 35%) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.lore-rows {
  max-height: 194px;
  padding: 4px;
  scrollbar-gutter: stable;
}
.lore-rows button {
  width: 100%;
  text-align: left;
  height: 31px;
}
.lore-rows small {
  flex: none;
  width: 21px;
  color: #b4a8d4;
  font: 12px var(--mono);
}
.lore-rows span {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.row-actions {
  border-top: 1px solid var(--line);
  padding: 4px 8px;
  gap: 2px;
  flex-wrap: wrap;
}
.row-actions .link {
  margin-right: auto;
  font-size: 14px;
}
.line-editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}
@media (max-width: 680px) {
  .lore-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .lore-rows {
    max-height: 101px;
  }
  .lore-mode button {
    font-size: 13px;
    padding: 5px;
  }
}
.expression {
  font: 15px/1.6 var(--mono);
}
.template-source {
  flex-wrap: wrap;
  color: var(--soft);
  font-size: 14px;
}
.template-help {
  margin-top: -8px;
  color: var(--soft);
}
.template-preview {
  overflow: auto;
  max-height: 25vh;
}
.operations,
.color-bar {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}
.operations button {
  background: #393953;
  border: 1px solid #52536b;
  border-radius: 3px;
  min-width: 27px;
  padding: 4px 8px;
  color: var(--soft);
  font: 14px var(--mono);
}
.operations button:hover {
  color: white;
  border-color: var(--accent);
  background: #483b70;
}
.variables {
  max-height: 120px;
}
.variables button {
  color: var(--accent-hi);
}
.row-spread input[type='search'] {
  height: 32px;
  max-width: 52%;
}
.test-values {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 10px;
}
.test-values label {
  display: flex;
  align-items: center;
  gap: 6px;
  font: 13px var(--mono);
  justify-content: space-between;
}
.test-values input[type='number'] {
  width: 78px;
  height: 32px;
}
.estimate {
  padding: 9px 12px;
  background: var(--well);
  color: var(--gold);
  display: flex;
  gap: 10px;
}
.estimate.ok {
  color: var(--success);
}
.color-bar button:not(.link),
.color-bar input[type='color'] {
  width: 25px;
  height: 25px;
  border: 1px solid #ffffff50;
  cursor: pointer;
  padding: 0;
}
.color-bar button:hover {
  outline: 2px solid white;
}
.rich-preview {
  padding: 12px;
  background: #151024;
  border: 2px solid #543485;
  font: 19px/1.45 var(--pixel);
  white-space: pre-wrap;
}
.toggle-label {
  margin-left: auto;
  font-size: 13px;
  color: var(--soft);
}
</style>
