<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { t } from '../lib/i18n.ts'
import Icon from './Icon.vue'

// Suggestions are not validation. Server-defined IDs and placeholders are
// valid even when the current project only contains a subset of the files.
const props = defineProps<{
  value: string
  label: string
  options: string[]
  labels?: Record<string, string>
  placeholder?: string
  autofocus?: boolean
}>()
const emit = defineEmits<{ change: [value: string] }>()
const uid = useId()
const input = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const value = ref(props.value)
const open = ref(false)
const selected = ref(-1)
const query = ref('')
watch(
  () => props.value,
  v => {
    value.value = v
  },
)
const results = computed(() => {
  const q = query.value.toLowerCase().trim()
  return q
    ? props.options.filter(
        key => key.toLowerCase().includes(q) || props.labels?.[key]?.toLowerCase().includes(q),
      )
    : props.options
})
const visible = computed(() => open.value && results.value.length)

async function reveal() {
  await nextTick()
  const row = list.value?.children[selected.value] as HTMLElement | undefined
  row?.scrollIntoView({ block: 'nearest' })
}

function toggle() {
  if (open.value) {
    open.value = false
    return
  }
  query.value = ''
  selected.value = props.options.indexOf(value.value)
  input.value?.focus()
  input.value?.select()
  open.value = true
  reveal()
}

function filter() {
  query.value = value.value
  selected.value = -1
  open.value = true
}

function move(step: number) {
  if (!open.value) {
    toggle()
  }
  const size = results.value.length
  if (!size) return
  if (selected.value === -1) {
    selected.value = step > 0 ? 0 : size - 1
  } else {
    selected.value = (size + selected.value + step) % size
  }
  reveal()
}

function commit(next: string) {
  open.value = false
  selected.value = -1
  value.value = next
  if (next !== props.value) {
    emit('change', next)
  }
}

function submit() {
  commit(visible.value && selected.value >= 0 ? results.value[selected.value] : value.value)
}

function cancel(event: KeyboardEvent) {
  if (open.value) {
    event.preventDefault()
    event.stopPropagation()
    open.value = false
    value.value = props.value
  }
}
</script>

<template>
  <div class="choice-input">
    <div class="choice-field">
      <input
        ref="input"
        :autofocus="autofocus"
        v-model="value"
        role="combobox"
        aria-autocomplete="list"
        :aria-label="label"
        :aria-expanded="!!visible"
        :aria-controls="visible ? uid : undefined"
        :aria-activedescendant="visible && selected >= 0 ? uid + '-' + selected : undefined"
        :placeholder="placeholder ?? t('选择或输入 ID')"
        :title="labels?.[value]"
        spellcheck="false"
        autocomplete="off"
        @input="filter"
        @blur="commit(value)"
        @keydown.esc="cancel"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.stop.prevent="submit"
      />
      <button
        v-if="options.length"
        type="button"
        class="icon-btn"
        :aria-label="t('查看{0}选项', label)"
        tabindex="-1"
        :aria-expanded="!!visible"
        @mousedown.prevent
        @click="toggle"
      >
        <Icon name="chevron-down" :size="16" />
      </button>
    </div>
    <div
      v-if="visible"
      ref="list"
      class="choice-list scroll"
      :id="uid"
      role="listbox"
      :aria-label="label"
      @mousedown.prevent
    >
      <div
        v-for="(id, i) of results"
        :id="uid + '-' + i"
        :key="id"
        role="option"
        :aria-selected="value === id"
        :class="{ active: i === selected }"
        @click="commit(id)"
      >
        <span v-if="labels?.[id] && labels[id] !== id">{{ labels[id] }}</span>
        <code>{{ id }}</code>
        <Icon name="check" v-if="value === id" :size="15" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.choice-input {
  min-width: 0;
  flex: 1;
}
.choice-field {
  position: relative;
  display: flex;
  align-items: center;
}
.choice-field input {
  padding-right: 34px;
  min-width: 0;
}
.choice-field .icon-btn {
  position: absolute;
  right: 2px;
  color: var(--muted);
}
.choice-field .icon-btn[aria-expanded='true'] {
  transform: rotate(180deg);
  color: var(--accent-hi);
}
.choice-list {
  max-height: min(212px, 32vh);
  margin-top: 5px;
  background: #191a2e;
  padding: 3px;
  border: 1px solid var(--edge);
  border-radius: 4px;
  box-shadow: 0 3px #121226;
  overscroll-behavior: contain;
}
.choice-list > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 9px;
  border-radius: 3px;
  cursor: pointer;
  padding: 7px 8px;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.choice-list > div[aria-selected='true'] {
  color: var(--accent-hi);
}
.choice-list .active,
.choice-list > div:hover {
  background: #473766;
  color: #fff;
}
.choice-list .icon {
  margin-left: auto;
  flex: none;
}
.choice-list code {
  color: #caccf0;
  font-size: 13px;
}
</style>
