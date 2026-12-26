<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed } from 'vue'
import { useWorkspace } from '../workspace.ts'
import type { Presentation } from '../lib/inventory.ts'

const editor = useWorkspace()
const views = computed<[Presentation, string, string][]>(() => [
  ['inventory', t('箱子'), t('箱子菜单')],
  ['dialog', 'Dialog', t('Java 版对话框')],
  ['form', 'FormUI', t('基岩版表单')],
])
</script>

<template>
  <div class="game-tabs" role="group" :aria-label="t('预览模式')">
    <button
      v-for="[id, name, description] of views"
      :key="id"
      :title="description"
      :aria-pressed="id === editor.presentation"
      @click="editor.presentation = id"
    >
      {{ name }}
    </button>
  </div>
</template>

<style scoped>
.game-tabs {
  display: flex;
  flex: none;
  align-items: stretch;
  padding: 3px;
  gap: 2px;
  border-radius: 5px;
  background: #18192d;
  border: 1px solid #41415e;
}
.game-tabs button {
  font: 500 13px/1 var(--sans);
  color: #bcbbd5;
  height: 26px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: 3px;
}
.game-tabs button[aria-pressed='true'] {
  background: #444363;
  border-color: #69668b;
  color: #fff;
  box-shadow: 0 2px #100f21;
}
.game-tabs button:hover {
  color: #f4efff;
}
</style>
