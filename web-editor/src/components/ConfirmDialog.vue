<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { useWorkspace } from '../workspace.ts'
import DialogShell from './DialogShell.vue'

const editor = useWorkspace()

function close() {
  editor.modal = ''
}

function run(action: () => void) {
  close()
  action()
}
</script>

<template>
  <DialogShell :title="editor.confirm.title" @close="close">
    <p>{{ editor.confirm.description }}</p>
    <template #footer>
      <button class="btn" @click="close">{{ t('取消') }}</button>
      <button
        v-if="editor.confirm.alternative"
        class="btn"
        @click="run(editor.confirm.alternative.run)"
      >
        {{ editor.confirm.alternative.label }}
      </button>
      <button
        class="btn"
        :class="
          /移除|删除|关闭|remove|delete|disable/i.test(editor.confirm.label) ? 'danger' : 'purple'
        "
        @click="run(editor.confirm.run)"
      >
        {{ editor.confirm.label }}
      </button>
    </template>
  </DialogShell>
</template>
