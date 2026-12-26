<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { ref } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { entryName } from '../lib/inventory.ts'
import { messageOf } from '../lib/files.ts'
import { parse, serialize } from '../lib/yaml.ts'
import { isMap } from 'yaml'
import DialogShell from './DialogShell.vue'
import YamlArea from './YamlArea.vue'

const editor = useWorkspace()
const entry = editor.selected!
const product = entry.kind === 'product'
const error = ref('')
const doc = parse(editor.current.source).doc
const node = doc.getIn(entry.path, true)
if (isMap(node)) {
  doc.contents = node
}
const original = serialize(doc)
const source = ref(original)

function close() {
  editor.modal = ''
}

function save() {
  if (source.value === original) return close()
  try {
    const edited = parse(source.value).doc.contents
    if (editor.edit(full => full.setIn(entry.path, edited))) {
      close()
    }
  } catch (err) {
    error.value = messageOf(err)
  }
}
</script>

<template>
  <DialogShell
    :title="(product ? t('商品 YAML') : t('按钮 YAML')) + ' · ' + entryName(entry)"
    wide
    @close="close"
  >
    <div class="form-stack">
      <p class="muted">
        {{ t('仅编辑') }}
        <code>{{ entry.path.join('.') }}</code>
        {{ t('内的配置，不包含最外层 ID。') }}
      </p>
      <div class="yaml-fragment">
        <YamlArea v-model="source" :file="entry.id" />
      </div>
      <p v-if="error" class="notice bad">{{ error }}</p>
    </div>
    <template #footer>
      <button class="btn" @click="close">{{ t('取消') }}</button>
      <button class="btn purple" @click="save()">{{ t('应用') }}</button>
    </template>
  </DialogShell>
</template>
