<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n.ts'
import { two } from '../lib/reset.ts'

const props = defineProps<{ value: string; title: string; interval?: boolean }>()
const emit = defineEmits<{ change: [value: string] }>()
const labels = computed(() => [t('小时'), t('分钟'), t('秒')])
const values = computed(() => props.value.split(':').slice(-3).map(Number))
const choices = computed(() =>
  values.value.map((current, i) => {
    const list = Array.from({ length: i ? 60 : props.interval ? 25 : 24 }, (_, n) => n)
    if (!list.includes(current)) {
      list.push(current)
    }
    return list
  }),
)

function update(index: number, event: Event) {
  const next = values.value.slice()
  next[index] = Number((event.target as HTMLSelectElement).value)
  emit('change', next.map(two).join(':'))
}
</script>
<template>
  <div class="clock-fields" role="group" :aria-label="title">
    <template v-for="(list, i) in choices" :key="i">
      <span v-if="i" aria-hidden="true">:</span>
      <select
        :title="labels[i]"
        :aria-label="title + ' · ' + labels[i]"
        :value="two(values[i])"
        @change="update(i, $event)"
      >
        <option v-for="n in list" :key="n" :value="two(n)">{{ two(n) }}</option>
      </select>
    </template>
  </div>
</template>
<style scoped>
.clock-fields {
  display: flex;
  align-items: center;
  flex: 1;
  gap: 5px;
  min-width: 0;
}
.clock-fields select {
  flex: 1;
  padding: 0 3px 0 7px;
  min-width: 0;
  font: 15px var(--mono);
  text-align: center;
}
.clock-fields span {
  color: var(--muted);
}
</style>
