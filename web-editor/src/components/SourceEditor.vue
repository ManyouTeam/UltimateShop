<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref } from 'vue'
import { isNode } from 'yaml'
import { useWorkspace } from '../workspace.ts'
import { parse, serialize } from '../lib/yaml.ts'
import { isVisual } from '../lib/files.ts'
import Icon from './Icon.vue'
import YamlArea from './YamlArea.vue'

const editor = useWorkspace()
const area = ref<InstanceType<typeof YamlArea>>()
const lineCount = computed(() => editor.current.source.split('\n').length)

function revealEntry() {
  if (!editor.selected) return
  // Visual edits preserve nodes but change their source offsets. Resolve the
  // selected item's current range only when the user requests it.
  const node = parse(editor.current.source).doc.getIn(editor.selected.path, true)
  if (isNode(node) && node.range) {
    area.value?.reveal(node.range[0])
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(editor.current.source)
    editor.notify(t('已复制 YAML'))
  } catch {
    editor.notify(t('浏览器不允许复制，请在编辑区按 Ctrl+A 再按 Ctrl+C。'), true)
  }
}

function format() {
  editor.updateSource(serialize(parse(editor.current.source).doc))
  editor.notify(t('已格式化 YAML'))
}

function remove() {
  editor.ask(
    t('移除文件？'),
    t('从工作区移除 {0}，可以通过撤销恢复。', editor.path),
    t('移除'),
    editor.removeFile,
  )
}
</script>

<template>
  <section class="panel source-editor">
    <div class="source-head panel-heading">
      <h2>
        <Icon name="file-text" />
        <span>{{ editor.path }}</span>
      </h2>
      <div class="inline-actions">
        <button
          class="icon-btn"
          :aria-label="t('撤销')"
          :disabled="!editor.canUndo"
          :title="t('撤销')"
          @click="editor.travel()"
        >
          <Icon name="undo" />
        </button>
        <button
          class="icon-btn"
          :aria-label="t('重做')"
          :disabled="!editor.canRedo"
          :title="t('重做')"
          @click="editor.travel(true)"
        >
          <Icon name="redo" />
        </button>
        <button
          class="icon-btn danger-text"
          :aria-label="t('移除文件')"
          :disabled="editor.files.length === 1"
          :title="t('移除文件')"
          @click="remove"
        >
          <Icon name="trash" />
        </button>
        <span class="divider"></span>
        <button class="btn" :disabled="!!editor.error" @click="format">
          <Icon name="code" />
          {{ t('格式化') }}
        </button>
        <button class="btn" @click="copy">
          <Icon name="copy" :size="17" />
          {{ t('复制') }}
        </button>
      </div>
    </div>
    <YamlArea
      ref="area"
      :file="editor.path"
      :model-value="editor.current.source"
      @update:model-value="editor.updateSource"
    />
    <div class="source-status" :class="{ invalid: !!editor.error }">
      <Icon :name="editor.error ? 'warning-diamond' : 'check'" />
      <div v-if="editor.error" class="scroll">{{ editor.error }}</div>
      <span v-else>
        {{ isVisual(editor.path) ? t('YAML 语法与布局检查通过') : t('YAML 语法检查通过') }}
      </span>
      <button
        v-if="editor.errorAt !== undefined"
        class="link"
        @click="area?.reveal(editor.errorAt)"
      >
        {{ t('定位错误') }}
      </button>
      <button
        v-else-if="
          editor.selected &&
          !editor.selected.inherited &&
          ['button', 'product'].includes(editor.selected.kind)
        "
        class="link"
        :title="editor.selected.id"
        @click="revealEntry"
      >
        {{ t('定位{0}', editor.selected.kind === 'product' ? t('商品') : t('按钮')) }}
      </button>
      <small>{{ t('{0} 行', lineCount) }}</small>
    </div>
  </section>
</template>
