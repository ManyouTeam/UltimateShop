<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { catalog } from '../lib/catalog.ts'
import { conditionKey } from '../lib/schema.ts'
import {
  append,
  tagValue,
  converted,
  dataType,
  dataTypes,
  nextKey,
  renameField,
  replaceValue,
  validateKey,
  valueAt,
  type Key,
} from '../lib/structure.ts'
import { ensureSection, newKeyFor, type Recipe } from '../lib/formats.ts'
import { messageOf } from '../lib/files.ts'
import { renameEntry } from '../lib/edits.ts'
import { isSection, put, str } from '../lib/yaml.ts'
import DialogShell from './DialogShell.vue'
import ChoiceInput from './ChoiceInput.vue'
import Icon from './Icon.vue'

const props = defineProps<{ original?: Key; recipe?: Recipe }>()
const emit = defineEmits<{ close: [] }>()
const editor = useWorkspace()
const ctx = editor.form
const array = Array.isArray(ctx.data)
const editing = props.original !== undefined
const before = valueAt(ctx.data, [props.original ?? ''])
const original = editing ? before : (props.recipe?.value ?? '')
const isTag = ctx.kind === 'nbtValues'
const tag = String(ctx.path.at(-1))
const originalType = isTag ? (tag === 'string' ? 'string' : 'number') : dataType(original)
const key = ref(
  String(
    editing
      ? props.original
      : props.recipe
        ? newKeyFor(ctx, props.recipe)
        : nextKey(ctx.data, array ? '' : ''),
  ),
)
if (
  !editing &&
  (!props.recipe || ctx.kind === 'nbtValues' || ctx.kind === 'pluginEnchants') &&
  !array
) {
  key.value = ''
}
const type = ref(originalType)
const copy = ref(false)
const bind = ref(!editing && !!props.recipe && ['variants', 'limits', 'values'].includes(ctx.kind))
const input = ref(str(original))
const error = ref('')
const converting = computed(() => type.value !== originalType)
const column = computed(() =>
  copy.value ? t('创建副本') : editing ? t('保存字段') : t('添加字段'),
)
const paired =
  ctx.kind === 'variants'
    ? conditionKey(ctx.config, 'display-item')
    : ctx.kind === 'limits'
      ? String(ctx.path.at(-1)) + '-conditions'
      : ctx.kind === 'values'
        ? ctx.scope.id === 'conditional'
          ? 'conditions'
          : 'value-conditions'
        : ''
const pairPath = [...ctx.path.slice(0, -1), paired]

function apply() {
  const next = array
    ? editing && !copy.value
      ? props.original!
      : (ctx.data as unknown[]).length
    : key.value.trim()
  try {
    const changed = editing && next !== props.original
    if (!array && (!editing || changed || copy.value)) {
      validateKey(ctx.data, String(next))
    }
    const struct = type.value === 'object' || type.value === 'array'
    const data = isTag
      ? tagValue(tag, input.value)
      : !converting.value && struct
        ? original
        : converted(type.value, input.value)
    const at = [...ctx.path, next]
    const ok = editor.mutate(doc => {
      if (copy.value || !editing) {
        append(doc, ctx.path, next, data)
      } else {
        if (changed) {
          const inv = editor.inv
          const entry =
            ctx.kind === 'products'
              ? inv?.products.get(String(props.original))
              : ctx.kind === 'buttons'
                ? inv?.buttons.get(String(props.original))
                : undefined
          if (entry && inv && entry.path.slice(0, -1).join('.') === ctx.path.join('.')) {
            renameEntry(doc, inv, entry, String(next))
          } else {
            renameField(doc, [...ctx.path, props.original!], String(next))
          }
          if (paired && doc.hasIn([...pairPath, props.original!])) {
            renameField(doc, [...pairPath, props.original!], String(next))
          }
        }
        if (converting.value || (!struct && input.value !== str(original))) {
          replaceValue(doc, at, data)
        }
      }
      if (bind.value && paired && next !== 'default' && !doc.hasIn([...pairPath, next])) {
        ensureSection(doc, editor.root, pairPath)
        put(doc, [...pairPath, next], {})
      }
    })
    if (ok) {
      emit('close')
      if (struct && (!editing || copy.value || converting.value)) {
        editor.openForm(at)
      }
    }
  } catch (e) {
    error.value = messageOf(e)
  }
}

function duplicate() {
  copy.value = !copy.value
  key.value = String(
    copy.value ? nextKey(ctx.data, String(props.original) + '_copy') : props.original,
  )
}
</script>

<template>
  <DialogShell
    :title="recipe?.name || (editing ? t('管理字段') : t('自定义字段'))"
    @close="emit('close')"
  >
    <form id="field-form" class="form-stack" @submit.prevent="apply">
      <div class="prop-field" v-if="ctx.kind === 'enchants'">
        {{ t('附魔 ID') }}
        <ChoiceInput
          :value="key"
          autofocus
          :label="t('附魔 ID')"
          @change="key = $event"
          :options="Object.keys(catalog.vanilla.enchantment)"
          :labels="catalog.vanilla.enchantment"
        />
      </div>
      <label class="prop-field" v-else-if="!array">
        {{ t('字段名 / ID') }}
        <input
          v-model="key"
          autofocus
          spellcheck="false"
          :aria-label="t('字段名或 ID')"
          :placeholder="t('例如：vip')"
        />
      </label>
      <label class="prop-field" v-if="!recipe && !isTag">
        {{ t('数据类型') }}
        <select v-model="type">
          <option v-for="(name, id) of dataTypes" :key="id" :value="id">{{ name }}</option>
        </select>
      </label>
      <label v-if="type === 'string'" class="prop-field">
        {{ t('内容') }}
        <textarea v-model="input" rows="3" :aria-label="t('字段内容')" />
      </label>
      <label v-else-if="type === 'number'" class="prop-field">
        {{ ctx.kind === 'enchants' ? t('附魔等级') : t('数值') }}
        <input v-model="input" inputmode="decimal" :aria-label="t('字段数值')" />
      </label>
      <label v-else-if="type === 'boolean'" class="setting-row">
        {{ t('开关') }}
        <input
          class="switch"
          type="checkbox"
          :checked="input === 'true'"
          @change="input = String(($event.target as HTMLInputElement).checked)"
        />
      </label>
      <label v-if="!editing && paired && key !== 'default'" class="setting-row">
        {{ t('同步创建同名条件组') }}
        <input type="checkbox" v-model="bind" class="switch" />
      </label>
      <p
        v-if="editing && !copy && converting && (isSection(before) || Array.isArray(before))"
        class="notice"
      >
        {{ t('更改数据类型会替换原有子字段，可通过撤销恢复。') }}
      </p>
      <p v-if="error" class="notice bad" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <button v-if="editing" class="btn push" @click="duplicate">
        <Icon name="copy" />
        {{ copy ? t('取消复制') : t('复制') }}
      </button>
      <button class="btn" @click="emit('close')">{{ t('取消') }}</button>
      <button class="btn purple" type="submit" form="field-form">{{ column }}</button>
    </template>
  </DialogShell>
</template>
