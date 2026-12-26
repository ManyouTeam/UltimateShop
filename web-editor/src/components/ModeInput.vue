<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed } from 'vue'
import { modes, modeInfo } from '../lib/modes.ts'

const props = defineProps<{
  label: string
  value: string
  product?: boolean
  inherited?: string
  inline?: boolean
}>()
const emit = defineEmits<{ change: [mode: string] }>()
const info = computed(() => modeInfo(props.value || props.inherited || 'ANY', props.product))
</script>

<template>
  <div class="mode-input">
    <div :class="{ 'row-spread': !inline }">
      <strong v-if="!inline">{{ label }}</strong>
      <select
        :aria-label="label"
        :value="value"
        @change="emit('change', ($event.target as HTMLSelectElement).value)"
      >
        <option v-if="inherited !== undefined || !value" value="">
          {{ t('沿用默认 · {0}', inherited || 'ANY') }}
        </option>
        <option v-if="value && !(modes as readonly string[]).includes(value)" :value="value">
          {{ value }}
        </option>
        <option v-for="mode in modes" :key="mode" :value="mode">
          {{ modeInfo(mode, product).title }} · {{ mode }}
        </option>
      </select>
    </div>
    <small v-if="!inline">{{ info.note }}</small>
  </div>
</template>

<style scoped>
.mode-input {
  display: grid;
  min-width: 0;
  gap: 7px;
}
.mode-input .row-spread {
  flex-wrap: wrap;
}
.mode-input .row-spread select {
  width: auto;
  max-width: 100%;
  height: 35px;
}
.mode-input small {
  color: #c3c1db;
  line-height: 1.55;
}
</style>
