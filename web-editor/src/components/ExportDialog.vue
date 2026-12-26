<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref } from 'vue'
import { analyze, useWorkspace } from '../workspace.ts'
import { download, fileId, isShop, messageOf, pack } from '../lib/files.ts'
import { bundleFiles } from '../lib/references.ts'
import DialogShell from './DialogShell.vue'
import Icon from './Icon.vue'

const editor = useWorkspace()
const project = ref(false)
const checks = ref(bundleFiles(editor.files).map(f => f.path))
const saving = ref(false)
const error = ref('')
const current = editor.current
const files = computed(() =>
  project.value ? editor.files.filter(f => checks.value.includes(f.path)) : [current],
)
const name = computed(() => (project.value ? 'UltimateShop.zip' : current.path.split('/').at(-1)!))
const dir = current.path.slice(0, current.path.lastIndexOf('/') + 1)
const command =
  isShop(current.path) || current.path.startsWith('menus/common_menus/')
    ? '/shop menu ' + fileId(current.path)
    : ''

function close() {
  editor.modal = ''
}

function selectFormat(format: 'yaml' | 'zip') {
  project.value = format === 'zip'
  error.value = ''
}

async function save() {
  error.value = ''
  saving.value = true
  try {
    for (const file of files.value) {
      const result = analyze(file, editor.files)
      if (result.error) {
        throw new Error(file.path + '：' + result.error)
      }
    }
    download(name.value, project.value ? pack(files.value) : current.source)
    close()
    editor.notify(t('已生成 {0}', name.value))
  } catch (err) {
    error.value = messageOf(err)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <DialogShell :title="t('导出配置')" @close="close">
    <div class="form-stack">
      <div class="segmented">
        <button :aria-pressed="!project" @click="selectFormat('yaml')">{{ t('当前文件') }}</button>
        <button :aria-pressed="project" @click="selectFormat('zip')">{{ t('打包 ZIP') }}</button>
      </div>
      <div class="export-file">
        <Icon :name="project ? 'folder' : 'file-text'" :size="32" />
        <div>
          <strong>{{ name }}</strong>
          <p>{{ project ? t('已选 {0} 个配置文件', files.length) : editor.title }}</p>
        </div>
      </div>
      <template v-if="project">
        <div class="row-spread">
          <strong>{{ t('选择导出文件') }}</strong>
          <button
            class="link"
            @click="
              checks = checks.length === editor.files.length ? [] : editor.files.map(f => f.path)
            "
          >
            {{ checks.length === editor.files.length ? t('取消全选') : t('全选') }}
          </button>
        </div>
        <div class="file-preview scroll">
          <label v-for="file in editor.files" :key="file.path">
            <input type="checkbox" v-model="checks" :value="file.path" />
            <code>{{ file.path }}</code>
            <small v-if="file.example">{{ t('示例') }}</small>
          </label>
        </div>
      </template>
      <p class="notice" v-if="!project && editor.inv?.templateId">
        {{ t('该商店引用菜单模板 {0}，请确保服务器上有同名模板。', editor.inv.templateId) }}
      </p>
      <div class="install-info">
        <p>{{ t('备份原配置，{0}', project ? t('将压缩包解压到') : t('将文件放入')) }}</p>
        <code>plugins/UltimateShop/{{ project ? '' : dir }}</code>
        <p>
          {{ t('执行') }}
          <code>/shop reload</code>
          <template v-if="command && !project">
            {{ t('，再执行') }}
            <code>{{ command }}</code>
            {{ t('查看') }}
          </template>
          {{ t('。') }}
        </p>
      </div>
      <p v-if="error" role="alert" class="notice bad">{{ error }}</p>
    </div>
    <template #footer>
      <button class="btn" @click="close">{{ t('取消') }}</button>
      <button class="btn gold" :disabled="saving || !files.length" @click="save">
        <Icon name="download" />
        {{ project ? t('下载 ZIP') : t('下载 YAML') }}
      </button>
    </template>
  </DialogShell>
</template>
