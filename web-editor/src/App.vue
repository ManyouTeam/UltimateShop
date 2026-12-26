<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide } from 'vue'
import { createWorkspace, workspaceKey } from './workspace.ts'
import { t } from './lib/i18n.ts'
import LanguageMenu from './components/LanguageMenu.vue'
import { isMenu } from './lib/files.ts'
import Navigator from './components/Navigator.vue'
import FormEditor from './components/FormEditor.vue'
import Icon from './components/Icon.vue'
import logo from './assets/ultimateshop.jpeg'
import Board from './components/Board.vue'
import Inspector from './components/Inspector.vue'
import SourceEditor from './components/SourceEditor.vue'
import DialogHost from './components/DialogHost.vue'

const editor = createWorkspace()
provide(workspaceKey, editor)

function keyboard(event: KeyboardEvent) {
  if (editor.modal || document.querySelector('dialog[open]') || event.isComposing) return
  const target = event.target as HTMLElement
  const input = target.matches('input, textarea, select') || target.isContentEditable
  const key = event.key.toLowerCase()
  const cmd = event.ctrlKey || event.metaKey
  if (key === 'escape') {
    if (event.defaultPrevented) return
    if (editor.boardMode && editor.expanded) {
      if (input) {
        target.blur()
      }
      editor.collapse()
    } else {
      editor.moving = false
    }
  } else if (cmd && key === 's') {
    event.preventDefault()
    target.blur()
    editor.modal = 'export'
  } else if (!input && cmd && (key === 'z' || key === 'y')) {
    event.preventDefault()
    editor.travel(key === 'y' || event.shiftKey)
  } else if (!input && editor.boardMode && !editor.expanded && cmd && key === 'd') {
    event.preventDefault()
    editor.duplicate()
  } else if (!input && editor.boardMode && !editor.expanded && key === 'delete') {
    event.preventDefault()
    editor.remove()
  } else if (!input && key === '?') {
    editor.modal = 'help'
  }
}

function newShop() {
  editor.modal = 'new'
}

onMounted(() => window.addEventListener('keydown', keyboard))
onBeforeUnmount(() => window.removeEventListener('keydown', keyboard))
</script>

<template>
  <header class="app-header">
    <div class="wrap header-inner">
      <div class="brand">
        <img :src="logo" class="logo" alt="" />
        <span>
          UltimateShop
          <span class="brand-detail">Web Editor</span>
        </span>
      </div>
      <nav class="modes" :aria-label="t('编辑方式')">
        <button
          :aria-label="t('菜单布局')"
          :aria-pressed="editor.boardMode"
          @click="editor.switchMode('visual')"
        >
          <Icon name="grid-2x2-2" :size="18" />
          <span>{{ t('菜单布局') }}</span>
        </button>
        <button
          :aria-label="t('功能配置')"
          :aria-pressed="editor.formMode"
          @click="editor.switchMode('form')"
        >
          <Icon name="sliders-horizontal" :size="18" />
          <span>{{ t('功能配置') }}</span>
        </button>
        <button
          :aria-label="t('YAML 源码')"
          :aria-pressed="editor.sourceMode"
          @click="editor.switchMode('source')"
        >
          <Icon name="code" :size="19" />
          <span>{{ t('YAML 源码') }}</span>
        </button>
      </nav>
      <div class="actions">
        <LanguageMenu />
        <button
          class="icon-btn header-help"
          :title="t('使用指南 (?)')"
          :aria-label="t('使用指南')"
          @click="editor.modal = 'help'"
        >
          <Icon name="circle-question" :size="23" />
        </button>
        <button
          class="btn import-btn"
          :aria-label="t('导入')"
          :title="t('导入')"
          @click="editor.modal = 'import'"
        >
          <Icon name="upload" />
          <span>{{ t('导入') }}</span>
        </button>
        <button class="btn gold" @click="editor.modal = 'export'">
          <Icon name="download" />
          <span class="wide">{{ t('导出配置') }}</span>
          <span class="narrow">{{ t('导出') }}</span>
        </button>
      </div>
    </div>
  </header>

  <main class="wrap app-main">
    <div class="mobile-files">
      <button class="btn" @click="editor.modal = 'files'">
        <Icon name="folder" />
        {{ editor.path }}
        <Icon name="chevron-down" />
      </button>
      <button class="btn" :aria-label="t('新建商店或菜单')" @click="newShop">
        <Icon name="plus" />
      </button>
    </div>
    <div class="workspace" :class="{ 'source-mode': !editor.boardMode }">
      <aside class="panel sidebar"><Navigator /></aside>
      <SourceEditor v-if="editor.sourceMode" />
      <FormEditor v-else-if="editor.formMode" />
      <template v-else>
        <div class="layout-stage" :class="{ expanded: editor.expanded }">
          <Board :inert="editor.expanded" />
          <FormEditor v-if="editor.expanded" embedded />
        </div>
        <Inspector />
      </template>
    </div>

    <footer class="status">
      <span class="save-state" :class="{ failed: editor.saveError }">
        <span class="indicator"></span>
        {{ editor.saveError || (editor.saving ? t('正在保存…') : t('已自动保存至本地')) }}
      </span>
      <span
        v-if="editor.boardMode && !editor.expanded && editor.presentation === 'inventory'"
        class="hints"
      >
        <Icon name="mouse" :size="17" />
        {{ t('拖动调整位置') }}
        <span>·</span>
        {{ isMenu(editor.path) ? t('点击空槽添加按钮') : t('点击空槽添加商品') }}
      </span>
      <button @click="editor.modal = 'help'">
        <Icon name="keyboard" :size="19" />
        {{ t('快捷键') }}
      </button>
    </footer>
  </main>

  <DialogHost />
  <Transition name="toast">
    <div
      v-if="editor.toast && !editor.modal"
      class="toast"
      role="status"
      :class="{ error: editor.toastError }"
    >
      <Icon :name="editor.toastError ? 'warning-diamond' : 'check'" />
      {{ editor.toast }}
    </div>
  </Transition>
</template>
