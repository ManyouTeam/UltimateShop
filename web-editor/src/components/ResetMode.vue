<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n.ts'
import { catalog } from '../lib/catalog.ts'
import { resetChoice, resetLabels, switchReset } from '../lib/reset.ts'
import RequirementTags from './RequirementTags.vue'
import { resetRequirements } from '../lib/requirements.ts'

const props = defineProps<{
  mode: string
  value: string
  title: string
  inherit?: boolean
  placeholder?: boolean
}>()
const emit = defineEmits<{ change: [mode: string, time: string] }>()
const selected = computed(() => resetChoice(props.mode, props.value))
const modes = computed(() => {
  const options = catalog.resetModes.filter(id => !props.placeholder || !id.startsWith('COOLDOWN_'))
  options.splice(options.indexOf('TIMED') + 1, 0, 'cron')
  return options
})

function apply(event: Event) {
  const id = (event.target as HTMLSelectElement).value
  const { mode, time } = switchReset(id, props.mode, props.value, props.placeholder)
  emit('change', mode, time)
}
</script>
<template>
  <select class="reset-mode tag-select" :aria-label="title" :value="selected" @change="apply">
    <option v-if="inherit" value="">{{ t('沿用默认设置') }}</option>
    <option v-if="!modes.includes(selected) && (selected || !inherit)" :value="selected">
      {{ selected || t('请选择') }}
    </option>
    <option v-for="id of modes" :key="id" :value="id">
      {{ resetLabels[id] }}{{ inherit || id === 'cron' ? '' : ' · ' + id }}
      <RequirementTags choice :needs="resetRequirements(id)" />
    </option>
  </select>
</template>
