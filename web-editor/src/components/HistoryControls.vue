<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { useWorkspace } from '../workspace.ts'

const editor = useWorkspace()
</script>

<template>
  <div class="history-controls" role="group" :aria-label="t('撤销 / 重做')">
    <button :disabled="!editor.canUndo" :title="t('撤销 (Ctrl+Z)')" @click="editor.travel()">
      {{ t('撤销') }}
    </button>
    <button
      :disabled="!editor.canRedo"
      :title="t('重做 (Ctrl+Shift+Z)')"
      @click="editor.travel(true)"
    >
      {{ t('重做') }}
    </button>
  </div>
</template>

<style scoped>
.history-controls {
  display: flex;
  flex: none;
  font-size: 13px;
  color: var(--soft);
  border: 1px solid var(--edge);
  border-radius: 4px;
  background: #2d2e49;
}
.history-controls button {
  height: 32px;
  padding-inline: 8px;
  white-space: nowrap;
}
.history-controls button + button {
  border-left: 1px solid var(--edge);
}
.history-controls button:enabled:hover {
  color: white;
  background: #474865;
}
</style>
