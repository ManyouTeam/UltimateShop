<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { fileId, isShop, projectFiles, safeFileId } from '../lib/files.ts'
import { menuFile, pagedShop, shopFile } from '../lib/examples.ts'
import { parse, put, serialize, str } from '../lib/yaml.ts'
import Icon from './Icon.vue'
import DialogShell from './DialogShell.vue'

const editor = useWorkspace()
const creating = editor.modal === 'new'
const inv = editor.inv
const kind = ref<'fixed' | 'paged' | 'menu'>('fixed')
const shop = computed(() => (creating ? kind.value !== 'menu' : isShop(editor.path)))
const originalId = fileId(editor.path)
const name = ref(creating ? '' : str(inv?.settings['shop-name'], editor.title))
const title = ref(creating ? '{shop-name}' : str(inv?.menu.title, shop.value ? '{shop-name}' : ''))
const id = ref(creating ? '' : originalId)
const rows = ref(6)
const copy = ref(false)
const shops = projectFiles(editor.files.filter(f => isShop(f.path)))
const links = editor.fileList.filter(f => shops.some(shop => shop.path === f.path))
const fill = ref(links.length > 0 && links.length <= 54 && !shops[0].example)
const minRows = computed(() =>
  kind.value === 'paged'
    ? 2
    : kind.value === 'menu' && fill.value
      ? Math.ceil(links.length / 9)
      : 1,
)

function changeKind(value: typeof kind.value) {
  kind.value = value
  if (!shop.value) {
    copy.value = false
  }
  rows.value = Math.max(rows.value, minRows.value)
  error.value = ''
}

const options = [
  ['buy-more', t('批量购买'), true],
  ['hide-message', t('隐藏交易成功提示'), true],
  ['secret-shop-items', t('隐藏不可见商品'), true],
  ['allow-favourite', t('允许收藏'), true],
] as const
const original = Object.fromEntries(
  options.map(([key, , fallback]) => [
    key,
    creating ? (key === 'hide-message' ? false : fallback) : (inv?.settings[key] ?? fallback),
  ]),
)
const flags = ref({ ...original })
const target = computed(() => {
  const dir = creating
    ? shop.value
      ? 'shops/'
      : 'menus/common_menus/'
    : editor.path.slice(0, editor.path.lastIndexOf('/') + 1)
  return dir + id.value.trim() + '.yml'
})
const error = ref('')
const formTitle = computed(() =>
  creating
    ? shop.value
      ? t('新建商店')
      : t('新建菜单')
    : shop.value
      ? t('商店设置')
      : t('菜单设置'),
)

function close() {
  editor.modal = ''
}

function save() {
  const next = id.value.trim()
  if ((creating || shop.value) && !name.value.trim()) {
    return (error.value = shop.value ? t('请输入商店名称。') : t('请输入菜单标题。'))
  }
  if ((creating || next !== originalId) && !safeFileId(next)) {
    error.value = t('文件 ID 仅支持文字、数字、下划线或短横线，不含 .yml。')
    return
  }
  if (
    editor.files.some(
      f =>
        f.path.toLowerCase() === target.value.toLowerCase() && (creating || f.path !== editor.path),
    )
  ) {
    return (error.value = t('文件 ID 重复，请使用其他 ID。'))
  }
  if (creating) {
    const create = kind.value === 'paged' ? pagedShop : shopFile
    const file = copy.value
      ? { ...editor.current, example: false, path: target.value }
      : shop.value
        ? create(next, name.value.trim(), rows.value)
        : menuFile(next, name.value.trim(), rows.value, fill.value ? links : [])
    if (copy.value) {
      const { doc } = parse(file.source)
      put(doc, ['settings', 'shop-name'], name.value.trim())
      file.source = serialize(doc)
    }
    editor.include([file])
    editor.notify(t('已新建 {0}', target.value))
  } else {
    const changed = editor.edit(
      (doc, board) => {
        if (shop.value) {
          if (name.value.trim() !== str(board.settings['shop-name'], editor.title)) {
            put(doc, ['settings', 'shop-name'], name.value.trim())
          }
          for (const [key] of options) {
            if (flags.value[key] !== original[key]) {
              put(doc, ['settings', key], flags.value[key])
            }
          }
        }
        if (title.value !== str(board.menu.title, shop.value ? '{shop-name}' : '')) {
          put(doc, [...board.menuPath, 'title'], title.value)
        }
      },
      '',
      target.value,
    )
    if (changed) {
      close()
      editor.notify(t('已更新 {0}', editor.path))
    }
  }
}

function remove() {
  editor.confirmRemove()
}
</script>

<template>
  <DialogShell :title="formTitle" @close="close">
    <form class="form-stack" id="shop-settings" @submit.prevent="save">
      <div v-if="creating && !copy" class="segmented">
        <button type="button" :aria-pressed="kind === 'fixed'" @click="changeKind('fixed')">
          {{ t('固定槽位') }}
        </button>
        <button type="button" :aria-pressed="kind === 'paged'" @click="changeKind('paged')">
          {{ t('自动分页') }}
        </button>
        <button type="button" :aria-pressed="kind === 'menu'" @click="changeKind('menu')">
          {{ t('普通菜单') }}
        </button>
      </div>
      <template v-if="shop || creating">
        <label class="prop-field">
          {{ shop ? t('商店名称') : t('菜单标题') }}
          <input
            v-model="name"
            autofocus
            :placeholder="shop ? t('例如：海边杂货铺') : t('例如：商店大厅')"
          />
        </label>
        <label class="prop-field">
          {{ shop ? t('商店') : t('菜单') }} ID
          <span class="file-input">
            <input
              v-model="id"
              :placeholder="shop ? t('例如：seaside') : t('例如：main')"
              spellcheck="false"
            />
            <span>.yml</span>
          </span>
        </label>
        <p v-if="!creating && originalId !== id.trim()" class="notice">
          {{ t('将同步更新项目内的直接引用。请另行核对命令和动态占位符。') }}
        </p>
      </template>
      <template v-if="creating">
        <label v-if="shop && inv?.shop" class="setting-row">
          {{ t('复制当前商店的商品和布局') }}
          <input type="checkbox" class="switch" v-model="copy" />
        </label>
        <label v-if="!shop && links.length && links.length <= 54" class="setting-row">
          {{ t('自动添加 {0} 个{1}商店入口', links.length, shops[0].example ? t('示例') : '') }}
          <input
            type="checkbox"
            class="switch"
            v-model="fill"
            @change="rows = Math.max(rows, minRows)"
          />
        </label>
        <template v-if="!copy">
          <label class="prop-field">
            {{ t('布局大小') }}
            <select v-model="rows">
              <option v-for="n in 6" :key="n" :value="n" :disabled="n < minRows">
                {{ t('9 × {0}（{1} 格）', n, n * 9) }}
              </option>
            </select>
          </label>
          <small v-if="kind === 'paged'">
            {{ t('每页按顺序填入 {0} 件商品，末行设有翻页和关闭按钮。', (rows - 1) * 9) }}
          </small>
          <small v-if="!shop">{{ t('普通菜单可配置打开商店、发送消息或执行命令等按钮。') }}</small>
        </template>
      </template>
      <template v-else>
        <label class="prop-field">
          {{ t('菜单标题') }}
          <input v-model="title" placeholder="{shop-name}" />
        </label>
        <p v-if="inv?.templateId" class="notice">
          {{ t('引用模板：{0}。标题与布局的改动仅覆盖本商店。', inv.templateId) }}
        </p>
        <div v-if="shop" class="setting-list">
          <label v-for="[key, label] in options" :key="key" class="setting-row">
            {{ label }}
            <input type="checkbox" class="switch" v-model="flags[key]" />
          </label>
        </div>
      </template>
      <p v-if="error" class="notice bad" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <button
        v-if="!creating"
        class="icon-btn push danger-text"
        :title="t('移除文件')"
        :aria-label="t('移除文件')"
        :disabled="editor.files.length === 1"
        @click="remove"
      >
        <Icon name="trash" />
      </button>
      <button class="btn" @click="close">{{ t('取消') }}</button>
      <button class="btn purple" type="submit" form="shop-settings">
        {{ creating ? (shop ? t('创建商店') : t('创建菜单')) : t('保存设置') }}
      </button>
    </template>
  </DialogShell>
</template>
