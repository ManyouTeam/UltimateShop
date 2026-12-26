<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, nextTick, ref } from 'vue'
import { calculate, functions, variables } from '../lib/calculator.ts'
import { useWorkspace } from '../workspace.ts'
import { fileId, messageOf } from '../lib/files.ts'
import { scopeOf } from '../lib/catalog.ts'
import { child } from '../lib/yaml.ts'
import { legacyColors } from '../lib/text.ts'
import DialogShell from './DialogShell.vue'
import Icon from './Icon.vue'
import RichText from './RichText.vue'

const props = defineProps<{ value: string; math?: boolean; title?: string }>()
const emit = defineEmits<{ close: []; save: [value: string] }>()
const editor = useWorkspace()
const input = ref<HTMLTextAreaElement>()
const value = ref(props.value)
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
const format = [
  [t('粗体'), '&l', '<bold>'],
  [t('斜体'), '&o', '<italic>'],
  [t('下划线'), '&n', '<underlined>'],
  [t('删除线'), '&m', '<strikethrough>'],
  [t('重置'), '&r', '<reset>'],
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

async function insert(prefix: string, suffix = '') {
  const area = input.value!
  const { selectionStart: a, selectionEnd: b } = area
  value.value =
    value.value.slice(0, a) + prefix + value.value.slice(a, b) + suffix + value.value.slice(b)
  await nextTick()
  area.focus()
  area.setSelectionRange(a + prefix.length, b + prefix.length)
}

function addColor(index?: number) {
  const hex = index === undefined ? color.value : legacyColors[index]
  insert(mini.value ? '<' + hex + '>' : index === undefined ? '&' + hex : '&' + index.toString(16))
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
    :title="(math ? t('数学计算') : t('颜色与占位符')) + (title ? ' · ' + title : '')"
    wide
    @close="emit('close')"
  >
    <div class="form-stack">
      <textarea
        ref="input"
        class="expression"
        :aria-label="math ? t('计算表达式') : t('富文本内容')"
        autofocus
        spellcheck="false"
        rows="3"
        v-model="value"
      />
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
          <button v-for="[label, old, tag] in format" :key="old" @click="insert(mini ? tag : old)">
            {{ label }}
          </button>
          <label class="toggle-label">
            MiniMessage
            <input v-model="mini" type="checkbox" class="switch" />
          </label>
        </div>
        <div class="rich-preview"><RichText :text="value" /></div>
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
      <button class="btn purple" @click="emit('save', value)">
        {{ t('应用{0}', math ? t('公式') : t('文本')) }}
      </button>
    </template>
  </DialogShell>
</template>

<style scoped>
.expression {
  font: 15px/1.6 var(--mono);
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
