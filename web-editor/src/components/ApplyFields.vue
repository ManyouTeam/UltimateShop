<script setup lang="ts">
import { computed } from 'vue'
import { localizedLabels, t } from '../lib/i18n.ts'
import { useWorkspace } from '../workspace.ts'
import { applyKeys, applyValue, type ApplyKey, type ApplyValue } from '../lib/apply.ts'
import { str, type Section } from '../lib/yaml.ts'
import { messageOf } from '../lib/files.ts'

const props = defineProps<{ data: Section; price?: boolean; label?: string; mode?: string }>()
const emit = defineEmits<{ change: [key: ApplyKey, value: ApplyValue] }>()
const editor = useWorkspace()
const labels = localizedLabels({
  'start-apply': '起始交易次数',
  'end-apply': '截止交易次数',
  apply: '指定交易次数',
  cost: '指定次数的金额',
})
const hints = computed(() => ({
  'start-apply': '0',
  'end-apply': t('不限'),
  apply: '1, 5, 10',
  cost: listed.value ? '10, -1, 6' : t('请先填写指定交易次数'),
}))
const keys = computed(() => (props.price ? applyKeys : applyKeys.slice(0, -1)))
const start = computed(() => Number(props.data['start-apply'] ?? -1))
const end = computed(() => Number(props.data['end-apply'] ?? -1))
const listed = computed(() => Array.isArray(props.data.apply) && props.data.apply.length > 0)
const limited = computed(() => listed.value || start.value > 0 || end.value >= 0)

function text(key: ApplyKey) {
  const value = props.data[key]
  return Array.isArray(value) ? value.join(', ') : str(value)
}

function update(key: ApplyKey, event: Event) {
  const input = event.target as HTMLInputElement
  try {
    const next = applyValue(
      key,
      input.value,
      Array.isArray(props.data.apply) ? props.data.apply.length : 0,
    )
    input.value = Array.isArray(next) ? next.join(', ') : str(next)
    emit('change', key, next)
  } catch (error) {
    editor.notify(messageOf(error), true)
    input.value = text(key)
  }
}
</script>

<template>
  <div class="apply-fields">
    <div class="apply-controls">
      <label class="prop-field" v-for="key of keys" :key="key">
        <span>
          {{ labels[key] }}
          <code>{{ key }}</code>
        </span>
        <input
          :data-apply="key"
          :aria-label="label ? label + ' · ' + labels[key] : labels[key]"
          :value="text(key)"
          :placeholder="hints[key]"
          :disabled="key === 'cost' && !listed && !text(key)"
          :inputmode="key.endsWith('-apply') ? 'numeric' : 'text'"
          spellcheck="false"
          @change="update(key, $event)"
        />
      </label>
    </div>
    <small>{{ t('指定交易次数可填写多个整数，以逗号分隔。留空可移除对应设置。') }}</small>
    <small v-if="price && start >= 0 && end >= 0" class="caution">
      {{
        t(
          '当前插件同时读取到起始和截止次数时，这条价格始终生效。请只填写一端，或使用指定交易次数。',
        )
      }}
    </small>
    <small v-else-if="!price && end >= 0" class="caution">
      {{ t('当前插件使用起始次数判断截止条件，实际截止次数可能与设置不符。') }}
    </small>
    <small v-if="price && limited && mode?.startsWith('CLASSIC_')" class="caution">
      {{ t('固定单价模式按首份单价结算整批。要逐份判断交易次数，请改用 ANY 或 ALL。') }}
    </small>
    <small v-if="price && (listed || data.cost != null)">
      {{ t('金额与指定交易次数按顺序对应。未填或填 -1 时沿用原金额。') }}
    </small>
  </div>
</template>

<style scoped>
.apply-fields {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.apply-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(125px, 100%), 1fr));
  gap: 10px;
  margin-bottom: 3px;
}
.apply-controls .prop-field {
  min-width: 0;
  gap: 6px;
  font-size: 13px;
  justify-content: end;
}
.apply-controls code {
  display: block;
  color: var(--muted);
  font: 12px/1.55 var(--mono);
}
.apply-controls input {
  font: 14px var(--mono);
  height: 36px;
}
.apply-controls input:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  font: 12px var(--sans);
}
.apply-fields small {
  font: 12px/1.55 var(--sans);
  color: var(--muted);
}
.apply-fields .caution {
  color: var(--gold);
}
@media (max-width: 600px) {
  .apply-controls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .apply-controls label:last-child:nth-child(3) {
    grid-column: 1 / -1;
  }
}
</style>
