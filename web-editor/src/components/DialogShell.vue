<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useWorkspace } from '../workspace.ts'
import Icon from './Icon.vue'

defineProps<{ title: string; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const root = ref<HTMLDialogElement>()
const editor = useWorkspace()
const backdrop = ref(false)
onMounted(() => root.value?.showModal())
onBeforeUnmount(() => root.value?.close())
</script>

<template>
  <dialog
    class="panel dialog"
    :class="{ large: wide }"
    ref="root"
    :aria-label="title"
    @cancel.prevent="emit('close')"
    @pointerdown="backdrop = $event.target === root"
    @click="backdrop && $event.target === root && emit('close')"
  >
    <div class="dialog-content">
      <div class="panel-heading">
        <h2>{{ title }}</h2>
        <slot name="tools" />
        <button
          class="icon-btn"
          :title="t('关闭')"
          :aria-label="t('关闭弹窗')"
          @click="emit('close')"
        >
          <Icon name="close" />
        </button>
      </div>
      <div class="dialog-body scroll"><slot /></div>
      <p v-if="editor.toast && editor.toastError" class="notice bad" role="alert">
        {{ editor.toast }}
      </p>
      <div class="dialog-footer" v-if="$slots.footer"><slot name="footer" /></div>
    </div>
  </dialog>
</template>
