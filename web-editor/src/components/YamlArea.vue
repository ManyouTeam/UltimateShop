<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { basicSetup } from 'codemirror'
import { EditorView } from '@codemirror/view'
import { EditorState, Transaction } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { yaml } from '@codemirror/lang-yaml'

const props = defineProps<{ modelValue: string; file: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const container = ref<HTMLDivElement>()
let view: EditorView | undefined
let syncing = false
const theme = EditorView.theme({
  '&': { height: '100%', background: '#17172b', fontSize: '14px' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.7' },
  '.cm-content': { padding: '14px 0' },
  '.cm-line': { paddingLeft: '12px' },
  '.cm-gutters': { background: '#1d1e34', borderRight: '1px solid #353653', color: '#8789ac' },
  '.cm-activeLine, .cm-activeLineGutter': { background: '#36365390' },
  '&.cm-focused': { outline: 'none' },
  '.cm-search': { background: '#353451' },
  '.cm-search input': { width: '135px', height: '30px' },
})

function init() {
  view?.destroy()
  view = new EditorView({
    parent: container.value,
    state: EditorState.create({
      doc: props.modelValue,
      extensions: [
        basicSetup,
        oneDark,
        yaml(),
        theme,
        EditorView.contentAttributes.of({ 'aria-label': t('YAML 源码'), spellcheck: 'false' }),
        EditorState.tabSize.of(2),
        EditorView.updateListener.of(update => {
          if (!syncing && update.docChanged) {
            emit('update:modelValue', update.state.doc.toString())
          }
        }),
      ],
    }),
  })
}

function reveal(offset: number) {
  if (!view) return
  // CodeMirror counts CRLF as one character; YAML ranges count both.
  const anchor = props.modelValue.slice(0, offset).replaceAll('\r\n', '\n').length
  view.dispatch({
    selection: { anchor },
    effects: EditorView.scrollIntoView(anchor, { y: 'center' }),
  })
  view.focus()
}

defineExpose({ reveal })
onMounted(init)
watch(() => props.file, init)
watch(
  () => props.modelValue,
  source => {
    if (!view || view.state.doc.toString() === source.replaceAll('\r\n', '\n')) return
    syncing = true
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: source },
      annotations: Transaction.addToHistory.of(false),
    })
    syncing = false
  },
)
onBeforeUnmount(() => view?.destroy())
</script>

<template>
  <div ref="container" class="yaml-area"></div>
</template>
