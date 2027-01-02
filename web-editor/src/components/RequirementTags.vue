<script setup lang="ts">
import { computed } from 'vue'
import { locale, t } from '../lib/i18n.ts'
import type { Requirements } from '../lib/requirements.ts'

const props = defineProps<{ needs?: Requirements; choice?: boolean }>()
const tags = computed(() => {
  const { premium, paper, plugin } = props.needs ?? {}
  const list = []
  if (premium) {
    list.push({ kind: 'paid', label: t('需要付费版') })
  }
  if (paper) {
    list.push({ kind: 'paper', label: t('需要 {0}', 'Paper ' + paper + '+') })
  }
  if (plugin) {
    list.push({ kind: 'plugin', label: t('需要 {0}', plugin) })
  }
  return list
})
</script>

<template>
  <span v-if="tags.length" class="requirement-tags">
    <span
      v-for="{ kind, label } in tags"
      :key="kind"
      class="requirement"
      :class="kind"
      :data-label="choice ? label : undefined"
      :title="choice ? undefined : label"
    >
      <template v-if="!choice">
        {{ kind === 'paid' && locale !== 'zh-CN' ? 'Premium' : label }}
      </template>
    </span>
  </span>
</template>

<style scoped>
/* Keep the closed select's native caption free of repeated requirements. */
.requirement[data-label]::before {
  content: attr(data-label);
}
.requirement-tags {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  white-space: normal;
  vertical-align: middle;
  line-height: 1;
}
.requirement-tags .requirement {
  display: inline-block;
  max-width: 100%;
  text-wrap: balance;
  padding: 2px 6px;
  font: 600 12px/1.25 var(--sans);
  letter-spacing: 0;
  text-shadow: none;
  border: 1px solid;
  border-radius: 4px;
  overflow-wrap: anywhere;
}
.requirement.paid {
  color: #ffdc81;
  background: #48351c;
  border-color: #916528;
}
.requirement.paper {
  color: #9cdeff;
  background: #153951;
  border-color: #38749a;
}
.requirement.plugin {
  color: #e3c3ff;
  background: #412d5c;
  border-color: #8054a8;
}
</style>
