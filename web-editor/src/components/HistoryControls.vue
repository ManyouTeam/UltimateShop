<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { useWorkspace } from '../workspace.ts'
import Icon from './Icon.vue'

const editor = useWorkspace()
</script>

<template>
  <div class="history-controls" role="group" :aria-label="t('撤销 / 重做')">
    <button
      :disabled="!editor.canUndo"
      :aria-label="t('撤销')"
      :title="t('撤销 (Ctrl+Z)')"
      @click="editor.travel()"
    >
      <Icon name="undo" :size="16" />
      <span>{{ t('撤销') }}</span>
    </button>
    <button
      :disabled="!editor.canRedo"
      :aria-label="t('重做')"
      :title="t('重做 (Ctrl+Shift+Z)')"
      @click="editor.travel(true)"
    >
      <Icon name="redo" :size="16" />
      <span>{{ t('重做') }}</span>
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
.history-controls .icon {
  display: none;
}
@container (max-width: 720px) {
  .history-controls .icon {
    display: inline-block;
  }
  .history-controls span {
    display: none;
  }
}
</style>
