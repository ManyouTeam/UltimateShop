<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref, shallowRef } from 'vue'
import { analyze, useWorkspace } from '../workspace.ts'
import { importYaml, messageOf, readFiles, type ConfigFile } from '../lib/files.ts'
import DialogShell from './DialogShell.vue'
import Icon from './Icon.vue'

const editor = useWorkspace()
const incoming = shallowRef<ConfigFile[]>([])
const onlyDemo = editor.files.every(f => f.example)
const replace = ref(onlyDemo)
const accepted = ref(false)
const includeErrors = ref(false)
const error = ref('')
const busy = ref(false)
const drag = ref(false)
const choose = ref<HTMLInputElement>()
const folder = ref<HTMLInputElement>()
const paste = ref(false)
const name = ref('my-shop.yml')
const source = ref('')
const issues = computed(() => {
  const all = [...incoming.value, ...editor.files]
  const problems = new Map<string, string>()
  for (const file of incoming.value) {
    const result = analyze(file, all)
    if (result.error) {
      problems.set(file.path, result.error)
    }
  }
  return problems
})
const selected = computed(() =>
  incoming.value.filter(f => includeErrors.value || !issues.value.has(f.path)),
)
const conflicts = computed(() => {
  const current = new Set(editor.files.map(f => f.path.toLowerCase()))
  return selected.value.filter(f => current.has(f.path.toLowerCase())).map(f => f.path)
})

function close() {
  editor.modal = ''
}

function reset() {
  error.value = ''
  incoming.value = []
  includeErrors.value = false
  replace.value = onlyDemo
  accepted.value = false
}

function selectSource(source: 'files' | 'paste') {
  paste.value = source === 'paste'
  reset()
}

function onDrop(event: DragEvent) {
  drag.value = false
  return read(event.dataTransfer?.files)
}

async function read(files?: FileList | null) {
  if (!files?.length || busy.value) return
  reset()
  busy.value = true
  try {
    incoming.value = await readFiles(Array.from(files))
  } catch (err) {
    error.value = messageOf(err)
  } finally {
    busy.value = false
    if (choose.value) {
      choose.value.value = ''
    }
    if (folder.value) {
      folder.value.value = ''
    }
  }
}

function readPaste() {
  reset()
  try {
    incoming.value = [importYaml(name.value.trim(), source.value)]
  } catch (err) {
    error.value = messageOf(err)
  }
}

function apply() {
  const files = selected.value
  editor.include(files, replace.value)
  editor.notify(t('已导入 {0} 个文件', files.length))
}
</script>

<template>
  <DialogShell :title="t('导入配置')" @close="close">
    <div class="form-stack">
      <template v-if="incoming.length">
        <div class="row-spread">
          <strong>{{ t('将导入 {0} / {1} 个文件', selected.length, incoming.length) }}</strong>
          <button class="link" @click="reset">{{ t('重新选择') }}</button>
        </div>
        <div class="file-preview scroll">
          <div v-for="file of incoming" :key="file.path">
            <div class="row-spread">
              <code>{{ file.path }}</code>
              <small v-if="conflicts.includes(file.path)">{{ t('同名') }}</small>
            </div>
            <small v-if="issues.has(file.path)" class="file-error">
              {{ issues.get(file.path) }}
            </small>
          </div>
        </div>
        <label v-if="issues.size" class="warning-box">
          <input type="checkbox" v-model="includeErrors" @change="accepted = false" />
          <span>
            {{ t('同时导入 {0} 个存在错误的文件，供源码修订。修正后方可导出。', issues.size) }}
          </span>
        </label>
        <label class="setting-row">
          {{ onlyDemo ? t('移除未修改的示例配置') : t('替换当前工作区') }}
          <input type="checkbox" class="switch" v-model="replace" @change="accepted = false" />
        </label>
        <label v-if="!onlyDemo && (conflicts.length > 0 || replace)" class="warning-box">
          <input type="checkbox" v-model="accepted" />
          <span>
            {{
              t(
                '{0}。可在本次编辑期间撤销。',
                replace
                  ? t('确认替换工作区中的 {0} 个文件', editor.files.length)
                  : t('确认覆盖 {0} 个同名文件', conflicts.length),
              )
            }}
          </span>
        </label>
      </template>
      <template v-else>
        <div class="segmented">
          <button :aria-pressed="!paste" @click="selectSource('files')">{{ t('本地文件') }}</button>
          <button :aria-pressed="paste" @click="selectSource('paste')">{{ t('粘贴 YAML') }}</button>
        </div>
        <template v-if="paste">
          <label class="prop-field">
            {{ t('文件名或插件相对路径') }}
            <input v-model="name" placeholder="my-shop.yml" />
          </label>
          <label class="prop-field">
            {{ t('配置内容') }}
            <textarea
              class="paste-area"
              v-model="source"
              spellcheck="false"
              rows="9"
              :placeholder="t('settings:\n  shop-name: 我的商店\nitems: {}')"
            ></textarea>
          </label>
        </template>
        <template v-else>
          <button
            class="dropzone"
            :class="{ hovering: drag }"
            :disabled="busy"
            @click="choose?.click()"
            @dragover.prevent="drag = true"
            @dragleave="drag = false"
            @drop.prevent="onDrop"
          >
            <Icon name="upload" :size="36" />
            <strong>{{ busy ? t('正在读取…') : t('拖入文件或点击选择') }}</strong>
            <small>{{ t('YML、YAML 或 ZIP，可多选') }}</small>
          </button>
          <input
            type="file"
            hidden
            multiple
            accept=".yml,.yaml,.zip"
            ref="choose"
            @change="read(choose?.files)"
          />
          <input
            type="file"
            hidden
            multiple
            webkitdirectory
            ref="folder"
            @change="read(folder?.files)"
          />
          <button class="btn" @click="folder?.click()" :disabled="busy">
            <Icon name="folder" />
            {{ t('选择配置目录') }}
          </button>
          <p class="muted">
            {{
              t(
                '商店与菜单模板可一并导入。草稿保存在当前浏览器内，请勿在公用设备上导入含密码的配置。',
              )
            }}
          </p>
        </template>
      </template>
      <p v-if="error" role="alert" class="notice bad">{{ error }}</p>
    </div>
    <template #footer>
      <button class="btn" @click="close">{{ t('取消') }}</button>
      <button
        v-if="incoming.length"
        class="btn purple"
        :disabled="
          !selected.length || (!onlyDemo && (conflicts.length > 0 || replace) && !accepted)
        "
        @click="apply"
      >
        {{ t('导入并打开') }}
      </button>
      <button
        v-else-if="paste"
        class="btn purple"
        :disabled="!source.trim() || !name.trim()"
        @click="readPaste"
      >
        {{ t('检查配置') }}
      </button>
    </template>
  </DialogShell>
</template>
