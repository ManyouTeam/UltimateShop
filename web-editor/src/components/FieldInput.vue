<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref, useId } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { inputFor } from '../lib/inputs.ts'
import { consumeEffects } from '../lib/itemRecords.ts'
import { type Field } from '../lib/schema.ts'
import { changeRule } from '../lib/formats.ts'
import { dataType, type Key } from '../lib/structure.ts'
import { child, numberOrExpression, put, section, str } from '../lib/yaml.ts'
import { material } from '../lib/materials.ts'
import { resize } from '../lib/edits.ts'
import Icon from './Icon.vue'
import RequirementTags from './RequirementTags.vue'
import { optionRequirements } from '../lib/requirements.ts'
import ItemArt from './ItemArt.vue'
import MaterialPicker from './MaterialPicker.vue'
import ExpressionDialog from './ExpressionDialog.vue'
import ModeInput from './ModeInput.vue'
import ResetInput from './ResetInput.vue'
import ResetMode from './ResetMode.vue'
import { syncPriceText } from '../lib/prices.ts'
import { tagValue } from '../lib/structure.ts'
import { resetError } from '../lib/reset.ts'
import ChoiceInput from './ChoiceInput.vue'
import RecordDialog from './RecordDialog.vue'

const props = defineProps<{ field: Field; fieldKey: Key; value: unknown }>()
const editor = useWorkspace()
const spec = computed(() =>
  inputFor(editor.form, props.fieldKey, props.field, props.value, editor.files, editor.root),
)
const type = computed(() => spec.value.type)
const label = computed(() => props.field.title)
const choices = computed(() =>
  spec.value.options?.map(id => ({
    id,
    label: spec.value.labels?.[id] ? spec.value.labels[id] + ' · ' + id : id,
    needs: optionRequirements(editor.form, String(props.fieldKey), id),
  })),
)
const text = computed(() => str(props.value))
const key = computed(() => [...editor.form.path, props.fieldKey])
const owner = computed(() => section(editor.form.data))
const listId = useId()
const picking = ref(false)
const editing = ref(false)
const editingRecord = ref(false)
const show = ref(false)
const math = computed(() => ['quantity', 'formula', 'expression', 'percent'].includes(type.value))
const numeric = computed(() => text.value !== '' && Number.isFinite(Number(text.value)))
const resetMode = computed(() =>
  str(
    owner.value[String(props.fieldKey).replace(/time$/, 'mode')],
    str(child(editor.config, 'use-times')['default-reset-mode']),
  ),
)
const resetKey = computed(() => String(props.fieldKey).replace(/mode$/, 'time'))

function applyResetMode(mode: string, time: string) {
  const at = editor.form.path
  editor.mutate(doc => {
    put(doc, key.value, mode)
    if (mode !== 'NEVER') {
      put(doc, [...at, resetKey.value], time)
    }
  })
}

function applyResetTime(value: string) {
  const error = resetError(resetMode.value, value)
  if (error) return editor.notify(error, true)
  update(value)
}

const hex = computed(() =>
  /^(?:#|0x)?[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(text.value)
    ? '#' + text.value.slice(-6)
    : '#ffffff',
)
const formatted = computed(() => {
  const [a, b = ''] = text.value.split('.')
  const min = b.replaceAll('#', '').length
  if (!/^[#,0]+(?:\.0*#*)?$/.test(text.value) || b.length > 20)
    return t('自定义 DecimalFormat 格式')
  return new Intl.NumberFormat('en-US', {
    useGrouping: a.includes(','),
    minimumFractionDigits: min,
    maximumFractionDigits: b.length,
  }).format(12345.6789)
})
const lines = computed(() => text.value.split('\n').length)

function update(raw: string | boolean) {
  if (raw === text.value && props.value != null) return true
  if (typeof raw === 'boolean') return editor.setField(key.value, raw)
  if (editor.form.kind === 'nbtValues') {
    try {
      return editor.setField(key.value, tagValue(String(editor.form.path.at(-1)), raw))
    } catch (err) {
      editor.notify((err as Error).message, true)
      return false
    }
  }
  if (props.fieldKey === 'type' && editor.form.kind === 'consumeEffect') {
    const ctx = editor.form
    const before = consumeEffects[text.value] ?? {}
    const next = consumeEffects[raw]
    editor.ask(
      t('切换类型？'),
      t('将替换原类型专用的参数及其子规则，保留通用触发设置。可通过撤销恢复。'),
      t('切换类型'),
      () => {
        editor.mutate(doc => {
          for (const name of Object.keys(before)) {
            if (!Object.hasOwn(next, name)) {
              put(doc, [...ctx.path, name], undefined)
            }
          }
          put(doc, [...ctx.path, 'type'], raw)
          for (const [name, data] of Object.entries(next)) {
            if (!Object.hasOwn(section(ctx.data), name)) {
              put(doc, [...ctx.path, name], data)
            }
          }
        })
      },
    )
    return false
  }
  if (props.fieldKey === 'type' && ['condition', 'action'].includes(editor.form.kind)) {
    const ctx = editor.form
    const run = () => editor.mutate(doc => changeRule(doc, ctx, raw))
    if (text.value) {
      editor.ask(
        t('切换类型？'),
        t('将替换原类型专用的参数及其子规则，保留通用触发设置。可通过撤销恢复。'),
        t('切换类型'),
        run,
      )
    } else {
      run()
    }
    return false
  }
  if (
    props.fieldKey === 'size' &&
    editor.inv &&
    editor.inv.menuPath.join('.') === editor.form.path.join('.')
  ) {
    const apply = () => editor.edit((doc, board) => resize(doc, board, Number(raw)))
    if (Number(raw) < Number(text.value)) {
      editor.ask(t('缩小布局？'), t('保留所有已用槽位。空间不足时不予调整。'), t('调整布局'), apply)
      return false
    }
    return apply()
  }
  if (
    ['number', 'probability'].includes(type.value) &&
    (!raw.trim() || !Number.isFinite(Number(raw)))
  ) {
    editor.notify(t('请填写有效数值。'), true)
    return false
  }
  if (type.value === 'probability' || (type.value === 'percent' && Number.isFinite(Number(raw)))) {
    const max = type.value === 'probability' ? 1 : 100
    if (!raw.trim() || Number(raw) < 0 || Number(raw) > max) {
      editor.notify(t('概率应在 0 至 {0} 之间。', max), true)
      return false
    }
  }
  if (
    type.value === 'quantity' &&
    Number.isFinite(Number(raw)) &&
    (Number(raw) < 1 || !Number.isSafeInteger(Number(raw)))
  ) {
    editor.notify(t('数量应为正整数或表达式。'), true)
    return false
  }
  const next =
    (type.value !== 'password' && dataType(props.value) === 'number') ||
    ['number', 'percent', 'probability'].includes(type.value)
      ? numberOrExpression(raw)
      : raw
  if (
    editor.form.kind === 'price' &&
    ['material', 'hook-item', 'name', 'economy-plugin', 'economy-type'].includes(
      String(props.fieldKey),
    )
  ) {
    return editor.mutate(doc => {
      put(doc, key.value, next)
      syncPriceText(doc, editor.form.path, owner.value, { ...owner.value, [props.fieldKey]: next })
    })
  }
  return editor.setField(key.value, next)
}

function finish(event: KeyboardEvent) {
  const target = event.target
  if (!event.isComposing && target instanceof HTMLInputElement && !target.closest('dialog')) {
    target.blur()
  }
}

function change(event: Event) {
  const el = event.target as HTMLInputElement
  if (!update(el.value)) {
    el.value = text.value
  }
}

function toggle(value: string) {
  const clicks = text.value.split(';;').filter(Boolean)
  update((clicks.includes(value) ? clicks.filter(t => t !== value) : [...clicks, value]).join(';;'))
}

function addClick(event: Event) {
  const select = event.target as HTMLSelectElement
  toggle(select.value)
  select.value = ''
}

function selectMaterial(material: string) {
  update(material)
  picking.value = false
}

function saveRecord(value: string) {
  update(value)
  editingRecord.value = false
}

function saveExpression(value: string) {
  update(value)
  editing.value = false
}

function color(hex: string) {
  const original = text.value
  const prefix = /^(?:#|0x)?[0-9a-f]{6,8}$/i.test(original) ? original.slice(0, -6) : '#'
  update(prefix + hex.slice(1).toUpperCase())
}
</script>

<template>
  <div class="input-box" :data-widget="type" @keydown.enter="finish">
    <label class="toggle-label" v-if="type === 'switch'">
      <small>{{ value ? t('开启') : t('关闭') }}</small>
      <input
        type="checkbox"
        class="switch"
        :aria-label="label"
        :checked="!!value"
        @change="update(($event.target as HTMLInputElement).checked)"
      />
    </label>
    <template v-else-if="type === 'material'">
      <button class="material-field" :aria-label="t('选择{0}', label)" @click="picking = true">
        <ItemArt :item="editor.saved.get(text) ?? material(text, str(owner.skull))" />
        <span>
          {{ editor.saved.get(text)?.name || material(text).name }}
          <small>{{ text }}</small>
        </span>
        <Icon name="chevron-down" :size="16" />
      </button>
      <MaterialPicker
        v-if="picking"
        :title="t('选择材质')"
        @close="picking = false"
        @pick="selectMaterial"
      />
    </template>
    <ModeInput
      v-else-if="type === 'combination'"
      :label="label"
      :value="text"
      :product="fieldKey === 'product-mode'"
      inline
      @change="update"
    />
    <ResetMode
      v-else-if="type === 'select' && String(fieldKey).endsWith('reset-mode')"
      :mode="text"
      :title="label"
      :value="str(owner[resetKey])"
      :placeholder="['random', 'custom'].includes(editor.form.scope.id)"
      @change="applyResetMode"
    />
    <select
      v-else-if="type === 'select'"
      :class="{ 'tag-select': choices?.some(choice => choice.needs) }"
      :aria-label="label"
      :value="text"
      @change="change"
    >
      <option v-if="!spec.options?.includes(text)" :value="text">{{ text || t('请选择') }}</option>
      <option v-for="{ id, label: caption, needs } in choices" :key="id" :value="id">
        {{ caption }}
        <RequirementTags v-if="needs" choice :needs="needs" />
      </option>
    </select>
    <template v-else-if="type === 'clicks'">
      <div class="clicks">
        <button
          v-for="click of text.split(';;').filter(Boolean)"
          class="chip"
          :key="click"
          @click="toggle(click)"
        >
          {{ spec.labels?.[click] || click }}
          <Icon name="close" :size="14" />
        </button>
        <select :aria-label="label" value="" @change="addClick">
          <option value="" disabled>{{ t('＋ 点击方式') }}</option>
          <option
            v-for="option in spec.options"
            :key="option"
            :value="option"
            :disabled="text.split(';;').includes(option)"
          >
            {{ spec.labels?.[option] }} · {{ option }}
          </option>
        </select>
      </div>
    </template>
    <ResetInput
      v-else-if="type === 'reset'"
      :value="text"
      :title="label"
      :mode="resetMode"
      @change="applyResetTime"
    />
    <div v-else-if="type === 'record' && spec.record" class="line">
      <input :aria-label="label" :value="text" spellcheck="false" @change="change" />
      <button class="icon-btn" :title="t('编辑 {0}', label)" @click="editingRecord = true">
        <Icon name="sliders-horizontal" :size="18" />
      </button>
      <RecordDialog
        v-if="editingRecord"
        :value="text"
        :record="spec.record"
        :component="editor.form.path.includes('component')"
        :provider="str(owner['hook-plugin'])"
        @close="editingRecord = false"
        @save="saveRecord"
      />
    </div>
    <div v-else-if="type === 'reference'" class="line">
      <ChoiceInput
        :label="label"
        :value="text"
        :options="spec.options ?? []"
        :labels="spec.labels"
        @change="update"
      />
      <button
        v-if="spec.target"
        class="icon-btn"
        :title="t('编辑 {0}', spec.target)"
        @click="editor.choose(spec.target, 'form')"
      >
        <Icon name="folder" :size="18" />
      </button>
    </div>
    <div v-else-if="type === 'password'" class="line">
      <input
        :aria-label="label"
        :value="text"
        :type="show ? 'text' : 'password'"
        autocomplete="new-password"
        @change="change"
      />
      <button class="icon-btn" :aria-pressed="show" :title="t('显示或隐藏')" @click="show = !show">
        <Icon name="eye" />
      </button>
    </div>
    <div v-else-if="type === 'color'" class="line">
      <input
        type="color"
        :value="hex"
        :aria-label="t('{0}选择器', label)"
        @change="color(($event.target as HTMLInputElement).value)"
      />
      <input :aria-label="label" :value="text" spellcheck="false" @change="change" />
    </div>
    <div v-else-if="type === 'decimal'">
      <input :value="text" :aria-label="label" :list="listId" @change="change" />
      <datalist :id="listId">
        <option>#,##0</option>
        <option>#,##0.00</option>
        <option>0.##</option>
      </datalist>
      <small>{{ formatted }}</small>
    </div>
    <div v-else-if="type === 'percent' || type === 'probability'" class="line">
      <input
        type="range"
        :value="text"
        min="0"
        :max="type === 'percent' ? 100 : 1"
        :step="type === 'percent' ? 0.1 : 0.01"
        :aria-label="t('{0}滑块', label)"
        @change="change"
      />
      <input
        class="short"
        type="number"
        :value="text"
        :aria-label="label"
        step="any"
        @change="change"
      />
      <template v-if="type === 'percent'">
        %
        <button class="icon-btn expression-btn" :title="t('公式编辑器')" @click="editing = true">
          <strong>ƒx</strong>
        </button>
      </template>
      <small v-else>{{ Number((Number(text) * 100).toFixed(2)) }}%</small>
    </div>
    <div v-else class="line">
      <button
        class="icon-btn"
        v-if="type === 'quantity' && numeric"
        :disabled="Number(text) <= 1"
        :aria-label="t('减少数量')"
        @click="update(String(Number(text) - 1))"
      >
        <Icon name="minus" :size="17" />
      </button>
      <textarea
        v-if="type === 'long' || lines > 1 || text.length > 57"
        :aria-label="label"
        :value="text"
        :rows="Math.max(2, Math.min(6, lines))"
        @change="change"
      />
      <input
        v-else
        :type="type === 'number' ? 'number' : 'text'"
        :aria-label="label"
        :value="text"
        :placeholder="spec.hint"
        step="any"
        @change="change"
      />
      <small v-if="spec.unit">{{ spec.unit }}</small>
      <button
        class="icon-btn"
        v-if="type === 'quantity' && numeric"
        :aria-label="t('增加数量')"
        @click="update(String(Number(text) + 1))"
      >
        <Icon name="plus" :size="17" />
      </button>
      <button
        v-if="math || type === 'rich' || type === 'command' || type === 'text'"
        class="icon-btn expression-btn"
        :title="math ? t('公式编辑器') : t('颜色与占位符')"
        :aria-label="(math ? t('公式编辑器 ') : t('颜色与占位符 ')) + label"
        @click="editing = true"
      >
        <strong v-if="math">ƒx</strong>
        <i v-else-if="type === 'rich'"></i>
        <span v-else>{ }</span>
      </button>
    </div>
    <ExpressionDialog
      v-if="editing"
      :value="text"
      :math="math"
      :conditional="editor.form.path.at(-1) === 'add-lore'"
      :title="label"
      @close="editing = false"
      @save="saveExpression"
    />
  </div>
</template>

<style scoped>
.input-box {
  min-width: 0;
  width: 100%;
}
.input-box .toggle-label {
  justify-content: flex-end;
}
.line,
.material-field,
.clicks,
.chip {
  display: flex;
  align-items: center;
  gap: 6px;
}
.line input,
.line textarea {
  min-width: 0;
  flex: 1;
}
.line input[type='color'] {
  padding: 2px;
  cursor: pointer;
  flex: 0 0 42px;
}
.line input.short {
  flex: 0 0 84px;
}
.line input[type='range'] {
  accent-color: var(--accent);
}
.line > small {
  white-space: nowrap;
}
.material-field {
  padding: 6px 10px;
  width: 100%;
  background: var(--well);
  border: 1px solid var(--edge);
  border-radius: 4px;
  text-align: left;
}
.material-field:hover {
  border-color: var(--accent);
}
.material-field > span:not(.item-art) {
  min-width: 0;
  flex: 1;
  display: grid;
  gap: 2px;
}
.material-field small {
  font: 12px var(--mono);
  overflow: hidden;
  text-overflow: ellipsis;
}
.clicks {
  flex-wrap: wrap;
}
.clicks select {
  width: 128px;
  height: 32px;
}
.chip {
  font-size: 13px;
  padding: 4px 6px;
  background: #433562;
  color: var(--accent-hi);
  border-radius: 3px;
}
.expression-btn {
  color: var(--accent-hi);
  font-family: var(--mono);
}
.expression-btn strong {
  font-size: 17px;
}
.expression-btn i {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: conic-gradient(#ff8897, #fff085, #5affc2, #919aff, #ef65ff, #ff8897);
}
</style>
