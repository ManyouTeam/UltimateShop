<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { scopeLocation, scopeOf, scopes } from '../lib/catalog.ts'
import { isVisual } from '../lib/files.ts'
import { isBranch } from '../lib/hierarchy.ts'
import { t } from '../lib/i18n.ts'
import OptionIcon from './OptionIcon.vue'
import RequirementTags from './RequirementTags.vue'
import { scopeRequirements } from '../lib/requirements.ts'
import ItemArt from './ItemArt.vue'
import Icon from './Icon.vue'

const editor = useWorkspace()
const query = ref('')
const filter = computed(() => query.value.trim().toLowerCase())
const list = ref<HTMLElement>()
const open = ref(new Set<string>())
const linksFor = ref('')
const parent = computed(() => (isBranch(editor.path) ? editor.path : editor.ancestors.at(-1)))
const demo = computed(() => editor.files.some(f => f.example))

const groups = computed(() => {
  const entries = editor.fileList.map(file => ({
    ...file,
    scope: scopeOf(file.path),
    links: editor.graph.parents(file.path),
  }))
  return [...scopes, scopeOf('other.yml')].flatMap(scope => {
    const files = entries.filter(file => file.scope === scope)
    if (!files.length && scope.id === 'other') return []
    const location = scopeLocation(scope)
    const matching = [scope.title, location].join(' ').toLowerCase().includes(filter.value)
    const shown = matching
      ? files
      : files.filter(file => [file.path, file.name].join(' ').toLowerCase().includes(filter.value))
    if (!matching && !shown.length) return []
    return [{ scope, location, files: shown }]
  })
})

function toggle(id: string) {
  if (open.value.has(id)) {
    open.value.delete(id)
  } else {
    open.value.add(id)
  }
}

function choose(path: string) {
  editor.choose(path, isVisual(path) ? 'visual' : 'form')
}

function editLink(path: string) {
  const links = editor.graph.parents(path)
  if (links.length === 1) {
    editor.showHierarchy(links[0].parent, links[0])
  } else {
    linksFor.value = linksFor.value === path ? '' : path
  }
}

watch(
  () => editor.path,
  async path => {
    query.value = ''
    linksFor.value = ''
    open.value.add(scopeOf(path).id)
    await nextTick()
    list.value?.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
  },
  { immediate: true },
)
</script>

<template>
  <div class="navigator">
    <div class="nav-head">
      <h2>
        <OptionIcon name="folder" :size="20" />
        {{ t('配置文件') }}
      </h2>
      <button
        class="icon-btn add-file"
        :aria-label="t('新建配置')"
        :title="t('新建配置')"
        @click="editor.newConfig()"
      >
        <Icon name="plus" :size="19" />
      </button>
    </div>
    <div v-if="demo" class="demo-note">
      <span>{{ editor.files.every(f => f.example) ? t('当前为示例项目') : t('含示例配置') }}</span>
      <button class="link" :aria-label="t('导入配置')" @click="editor.modal = 'import'">
        <Icon name="upload" :size="14" />
        {{ t('导入') }}
      </button>
    </div>
    <label class="search-field file-filter">
      <Icon name="search" :size="17" />
      <input
        type="search"
        v-model="query"
        :placeholder="t('搜索名称或 ID')"
        :aria-label="t('搜索配置文件')"
      />
    </label>
    <div class="file-list scroll" ref="list">
      <div
        v-for="{ scope, location, files } in groups"
        :key="scope.id"
        class="file-group"
        :data-scope="scope.id"
      >
        <button
          v-if="scope.fixed"
          class="file singleton"
          :title="location"
          :class="{ selected: editor.path === location }"
          :aria-current="editor.path === location"
          @click="files.length ? choose(location) : editor.newConfig(scope)"
        >
          <OptionIcon :name="scope.id" />
          <span class="file-label">
            <strong>{{ scope.title }}</strong>
            <small>{{ location }}</small>
          </span>
          <Icon :name="files.length ? 'chevron-right' : 'plus'" :size="16" />
        </button>
        <template v-else>
          <div class="folder-row">
            <button
              class="group-toggle"
              :title="location"
              :aria-expanded="!!filter || open.has(scope.id)"
              @click="files.length ? toggle(scope.id) : editor.newConfig(scope)"
            >
              <Icon
                :name="
                  files.length
                    ? open.has(scope.id) || filter
                      ? 'chevron-down'
                      : 'chevron-right'
                    : 'folder'
                "
                :size="15"
              />
              <strong>
                {{ scope.title }}
                <RequirementTags :needs="scopeRequirements(scope.id)" />
              </strong>
              <small>{{ files.length }}</small>
              <code class="scope-location">{{ location }}</code>
            </button>
            <button
              v-if="scope.id !== 'other'"
              class="icon-btn"
              :aria-label="t('新建{0}', scope.title)"
              :title="t('新建{0}', scope.title)"
              @click="editor.newConfig(scope)"
            >
              <Icon name="plus" :size="15" />
            </button>
          </div>
          <template v-if="filter || open.has(scope.id)">
            <div
              v-for="file in files"
              :key="file.path"
              class="file compact-file"
              :class="{ selected: editor.path === file.path }"
            >
              <button
                class="open-file"
                :title="file.path"
                :aria-current="editor.path === file.path"
                @click="choose(file.path)"
              >
                <ItemArt
                  v-if="isVisual(file.path)"
                  :item="
                    editor.saved.get(file.links[0]?.icon || file.icon) ??
                    (file.links[0]?.icon || file.icon)
                  "
                />
                <OptionIcon v-else :name="scope.id" />
                <span class="file-label">
                  <strong>{{ file.name }}</strong>
                  <small>{{ file.path.slice(scope.dir.length) }}</small>
                </span>
              </button>
              <button
                v-if="file.links.length"
                class="link-edit icon-btn"
                :title="t('管理「{0}」的入口', file.name)"
                :aria-label="t('管理入口 {0}', file.name)"
                @click="editLink(file.path)"
              >
                <Icon name="pencil" :size="15" />
              </button>
              <div v-if="linksFor === file.path" class="link-list">
                <button
                  v-for="link of file.links"
                  :key="link.parent + link.button"
                  class="link"
                  @click="editor.showHierarchy(link.parent, link)"
                >
                  {{ link.parent.split('/').at(-1) }} · {{ link.button }}
                </button>
              </div>
            </div>
          </template>
        </template>
      </div>
      <p v-if="!groups.length" class="muted">{{ t('没有匹配的配置') }}</p>
    </div>
    <div class="nav-footer">
      <button v-if="parent" class="btn" @click="editor.showHierarchy(parent)">
        <Icon name="plus" :size="17" />
        {{ t('添加下级') }}
      </button>
      <button v-else class="btn" @click="editor.modal = 'new'">
        <Icon name="plus" :size="17" />
        {{ t('新建商店或菜单') }}
      </button>
      <button
        class="icon-btn"
        :aria-label="t('项目与模板')"
        :title="t('项目与模板')"
        @click="editor.newConfig()"
      >
        <Icon name="folder" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.navigator {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.nav-head,
.demo-note,
.nav-footer,
.folder-row,
.open-file {
  display: flex;
  align-items: center;
  gap: 8px;
}
.nav-head,
.demo-note {
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
}
.nav-head h2 {
  font-size: 18px;
  gap: 7px;
}
.demo-note {
  flex-wrap: wrap;
  background: #302b48;
  padding-block: 7px;
  color: #d1cbe1;
  font-size: 13px;
}
.demo-note button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.file-list {
  padding: 8px 8px 3px;
  scrollbar-gutter: stable;
}
.file-group + .file-group {
  border-top: 1px solid var(--line);
  margin-top: 5px;
}
.folder-row {
  gap: 0;
  color: var(--accent-hi);
}
.group-toggle {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: 15px minmax(0, 1fr) auto;
  align-items: center;
  text-align: left;
  gap: 4px 6px;
  padding: 10px 3px;
  font-size: 14px;
}
.group-toggle strong,
.scope-location {
  overflow-wrap: anywhere;
}
.scope-location {
  grid-column: 2 / -1;
  color: #aaa8c9;
  font-size: 12px;
}
.folder-row button:hover {
  color: white;
}
.file-group .file {
  min-height: 54px;
  padding: 7px 6px;
  gap: 8px;
}
.file-group .singleton {
  padding-inline: 8px;
  color: var(--text);
}
.singleton:not(.selected) {
  background: #302e49;
}
.singleton:hover:not(.selected) {
  background: #3a3855;
}
.file-group .compact-file {
  padding-block: 0;
  flex-wrap: wrap;
}
.open-file {
  flex: 1;
  min-width: 0;
  padding: 8px 0 8px 6px;
  text-align: left;
}
.open-file .item-art {
  width: 24px;
}
.file-label strong {
  font-size: 14px;
}
.file-label small {
  font: 12px/1.3 var(--mono);
  white-space: normal;
  overflow-wrap: anywhere;
  color: #bdb9d4;
}
.selected .file-label small {
  color: #e0d2ff;
}
.file-group .icon-btn {
  width: 24px;
  height: 26px;
}
.link-edit {
  opacity: 0;
}
.compact-file:is(:hover, :focus-within, .selected) .link-edit {
  opacity: 1;
}
.link-list {
  display: grid;
  gap: 5px;
  width: 100%;
  padding-bottom: 7px;
}
.link-list button {
  overflow-wrap: anywhere;
}
.nav-footer {
  margin: 10px;
}
.nav-footer .btn {
  flex: 1;
  min-height: 34px;
  height: auto;
  padding: 7px;
  color: var(--accent-hi);
}
@media (max-width: 1060px) {
  .navigator {
    height: 60svh;
  }
  .nav-head h2 {
    display: none;
  }
  .file-filter {
    margin-top: 9px;
  }
  .link-edit {
    opacity: 1;
  }
}
</style>
