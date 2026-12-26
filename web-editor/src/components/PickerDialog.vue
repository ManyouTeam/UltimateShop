<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { ref } from 'vue'
import { useWorkspace } from '../workspace.ts'
import MaterialPicker from './MaterialPicker.vue'

const editor = useWorkspace()
const { purpose, slot } = editor.picker
const replacing = purpose === 'replace'
const target = editor.slots[slot]
const entry = editor.selected
const board = editor.inv!
const asButton = ref(purpose === 'button')
const allowButton =
  board.shop && !board.fallback && (!target || !board.markers.length) && !replacing
const canChangeProduct = !!entry?.product.material && !entry.product['hook-item']
const displayOnly = ref(
  !canChangeProduct ||
    (!!entry?.display.material && entry.display.material !== entry.product.material),
)

function close() {
  editor.modal = ''
}

function pick(id: string) {
  if (replacing) {
    editor.replace(id, displayOnly.value)
  } else {
    editor.place(id, target, asButton.value)
  }
}
</script>

<template>
  <MaterialPicker
    :title="replacing ? t('更换物品') : target ? t('选择物品 · 槽位 {0}', slot) : t('全部物品')"
    :search="editor.picker.query"
    @pick="pick"
    @close="close"
  >
    <template #tools>
      <div class="segmented" v-if="allowButton">
        <button :aria-pressed="!asButton" @click="asButton = false">{{ t('商品') }}</button>
        <button :aria-pressed="asButton" @click="asButton = true">{{ t('按钮') }}</button>
      </div>
    </template>
    <p v-if="!replacing && board.shop && board.markers.length" class="picker-hint">
      {{
        asButton ? t('将在此槽位添加菜单按钮。') : t('此布局按顺序填入商品，新增商品将排在末尾。')
      }}
    </p>
    <template #footer>
      <label class="toggle-label push" v-if="replacing && canChangeProduct">
        {{ t('仅修改展示物品') }}
        <input type="checkbox" class="switch" v-model="displayOnly" />
      </label>
    </template>
  </MaterialPicker>
</template>
