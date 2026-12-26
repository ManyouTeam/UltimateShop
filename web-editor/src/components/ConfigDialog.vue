<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref } from 'vue'
import { useWorkspace } from '../workspace.ts'
import {
  catalog,
  scopeLocation,
  scopeOf,
  scopePath,
  scopes,
  stockList,
  stockWorkspace,
  type Scope,
} from '../lib/catalog.ts'
import { examples } from '../lib/examples.ts'
import { fileId, safeFileId } from '../lib/files.ts'
import { createYaml } from '../lib/yaml.ts'
import { referrers } from '../lib/references.ts'
import DialogShell from './DialogShell.vue'
import OptionIcon from './OptionIcon.vue'
import RequirementTags from './RequirementTags.vue'
import { scopeRequirements } from '../lib/requirements.ts'
import Icon from './Icon.vue'

const editor = useWorkspace()
const manage = editor.modal === 'manage'
const scope = ref<Scope | undefined>(manage ? scopeOf(editor.path) : undefined)
const id = ref(manage ? fileId(editor.path) : '')
const template = ref('')
const query = ref('')
const duplicate = ref(false)
const error = ref('')
const matches = computed(() =>
  scopes.filter(s =>
    [s.title, scopeLocation(s), s.hint, s.template]
      .join(' ')
      .toLowerCase()
      .includes(query.value.toLowerCase().trim()),
  ),
)
const path = computed(() =>
  manage
    ? editor.path.slice(0, editor.path.lastIndexOf('/') + 1) + id.value.trim() + '.yml'
    : scope.value
      ? scopePath(scope.value, id.value.trim())
      : '',
)
const existing = computed(() =>
  editor.files.find(f => f.path.toLowerCase() === path.value.toLowerCase()),
)
const used = manage ? referrers(editor.files, editor.path) : []

function selectOperation(copy: boolean) {
  duplicate.value = copy
  id.value = fileId(editor.path) + (copy ? '_copy' : '')
}

function close() {
  editor.modal = ''
}

function open(path: string) {
  editor.choose(path, 'form')
}

function choose(s: Scope) {
  scope.value = s
  error.value = ''
  const source = scopePath(s)
  id.value = s.fixed || (editor.files.some(f => f.path === source) ? '' : s.template)
  template.value = s.id === 'item' ? 'blank-item' : source
  if (s.fixed && existing.value) {
    open(existing.value.path)
  }
}

if (!manage && editor.configScope) {
  choose(editor.configScope)
}

function save() {
  if (!scope.value || !safeFileId(id.value.trim()))
    return (error.value = t('请填写有效的文件 ID。'))
  if (existing.value && !(manage && !duplicate.value && existing.value.path === editor.path)) {
    return (error.value = t('文件 ID 重复，请使用其他 ID。'))
  }
  if (manage && !duplicate.value) {
    if (editor.renameFile(path.value)) {
      editor.notify(t('已更新文件和项目内的直接引用'))
    }
    return
  }
  const source = manage
    ? editor.current.source
    : template.value === 'blank-item'
      ? createYaml({ material: 'DIAMOND', amount: 1 })
      : template.value === 'blank'
        ? '{}\n'
        : catalog.stock[template.value]
  editor.include([{ path: path.value, source }])
  open(path.value)
  editor.notify(t('已新建 {0}', path.value))
}

function loadProject(stock: boolean) {
  const title = stock ? t('载入 US 默认项目') : t('载入多级菜单示例')
  const info = stock
    ? t('载入 US 随附的 {0} 个配置文件，包括全部语言文件。', Object.keys(catalog.stock).length)
    : t('载入 config.yml、商店大厅、两个分类菜单和六家商店。')
  editor.ask(
    t('{0}？', title),
    t('{0}将替换当前工作区，建议先导出 ZIP。可通过撤销恢复。', info),
    t('替换工作区'),
    () => {
      editor.include(stock ? stockWorkspace() : examples(), true)
      editor.notify(stock ? t('已载入 US 默认项目') : t('已载入多级菜单示例'))
    },
  )
}
</script>

<template>
  <DialogShell
    :title="manage ? t('管理配置文件') : scope ? t('新建{0}', scope.title) : t('新建配置')"
    :wide="!scope"
    @close="close"
  >
    <template v-if="!scope">
      <div class="project-tools">
        <button class="btn" @click="loadProject(true)">
          <OptionIcon name="crate" />
          {{ t('载入 US 默认项目') }}
        </button>
        <button class="btn" @click="loadProject(false)">
          <OptionIcon name="menu" />
          {{ t('载入多级菜单示例') }}
        </button>
      </div>
      <label class="search-field">
        <Icon name="search" />
        <input
          type="search"
          v-model="query"
          :aria-label="t('搜索功能')"
          :placeholder="t('搜索功能或目录，如：共享价格、UI、跨服')"
        />
      </label>
      <div class="scope-list scroll">
        <button
          class="scope"
          v-for="s in matches"
          :key="s.id"
          @click="choose(s)"
          :aria-label="s.title"
        >
          <OptionIcon :name="s.id" :size="29" />
          <span>
            <strong>{{ s.title }}</strong>
            <RequirementTags :needs="scopeRequirements(s.id)" />
            <code class="scope-location">{{ scopeLocation(s) }}</code>
            <small>{{ s.hint }}</small>
          </span>
          <Icon name="chevron-right" :size="17" />
        </button>
        <p v-if="!matches.length" class="muted">{{ t('没有匹配的功能。') }}</p>
      </div>
    </template>
    <form v-else id="create-config" class="form-stack" @submit.prevent="save">
      <div class="scope active">
        <OptionIcon :name="scope.id" :size="29" />
        <span>
          <strong>{{ scope.title }}</strong>
          <RequirementTags :needs="scopeRequirements(scope.id)" />
          <code class="scope-location">{{ scopeLocation(scope) }}</code>
          <small>{{ scope.hint }}</small>
        </span>
      </div>
      <div class="segmented" v-if="manage && !scope.fixed">
        <button type="button" :aria-pressed="!duplicate" @click="selectOperation(false)">
          {{ t('重命名') }}
        </button>
        <button type="button" :aria-pressed="duplicate" @click="selectOperation(true)">
          {{ t('复制文件') }}
        </button>
      </div>
      <label v-if="!manage" class="prop-field">
        {{ t('起始模板') }}
        <select v-model="template" :aria-label="t('起始模板')">
          <option value="blank-item" v-if="scope.id === 'item'">{{ t('基础物品') }}</option>
          <option v-for="f in stockList(scope)" :key="f" :value="f">
            {{ t('{0} · US 内置', fileId(f)) }}
          </option>
          <option value="blank">{{ t('空白配置节') }}</option>
        </select>
      </label>
      <label class="prop-field" v-if="!scope.fixed">
        {{ t('文件 ID') }}
        <span class="file-input">
          <input
            autofocus
            v-model="id"
            spellcheck="false"
            :placeholder="t('输入文件 ID')"
            :aria-label="t('文件 ID')"
          />
          <span>.yml</span>
        </span>
      </label>
      <code>{{ path }}</code>
      <p class="notice" v-if="manage && used.length">
        {{
          t(
            '项目中有 {0} 个文件引用此文件。{1}',
            used.length,
            duplicate
              ? t('复制不会改变现有引用。')
              : t('重命名将同步更新直接引用。请另行核对命令与动态占位符。'),
          )
        }}
      </p>
      <p v-if="error" class="notice bad" role="alert">{{ error }}</p>
    </form>
    <template #footer v-if="scope">
      <button
        v-if="manage"
        class="link push danger-text"
        :disabled="editor.files.length === 1"
        @click="editor.confirmRemove()"
      >
        {{ t('移除文件') }}
      </button>
      <button v-else class="btn back-btn push" @click="scope = undefined">
        <Icon name="chevron-left" :size="17" />
        {{ t('返回分类') }}
      </button>
      <button
        v-if="!manage && ['menu', 'shop'].includes(scope.id)"
        class="btn"
        @click="editor.modal = 'new'"
      >
        {{ t('从布局新建') }}
      </button>
      <button class="btn" @click="close">{{ t('取消') }}</button>
      <button class="btn purple" v-if="!manage || !scope.fixed" form="create-config" type="submit">
        {{ manage ? (duplicate ? t('创建副本') : t('保存文件名')) : t('创建配置') }}
      </button>
    </template>
  </DialogShell>
</template>

<style scoped>
.project-tools,
.scope-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.project-tools {
  margin-bottom: 16px;
}
.scope-list {
  max-height: 54svh;
  margin-top: 16px;
  padding-right: 4px;
}
.scope {
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  padding: 12px;
  border-radius: 4px;
  background: #1a1a32;
  border: 1px solid var(--edge);
}
.scope > span:not(.item-art) {
  display: grid;
  gap: 3px;
  flex: 1;
  min-width: 0;
}
.scope-list .scope {
  min-width: 0;
}
.scope small {
  line-height: 1.45;
}
.scope .icon {
  color: var(--muted);
}
.scope:hover,
.scope.active {
  background: #372e58;
  border-color: #8766d3;
}
@media (max-width: 610px) {
  .project-tools,
  .scope-list {
    grid-template-columns: 1fr;
  }
  .scope-list {
    max-height: 47svh;
  }
}
</style>
