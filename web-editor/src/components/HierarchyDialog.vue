<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { connect, entranceSlots, isBranch, isNode, unlink } from '../lib/hierarchy.ts'
import { fileId, isShop, messageOf, safeFileId } from '../lib/files.ts'
import { menuFile, pagedShop, shopFile } from '../lib/examples.ts'
import DialogShell from './DialogShell.vue'
import ItemArt from './ItemArt.vue'
import MaterialPicker from './MaterialPicker.vue'

const editor = useWorkspace()
const { parent: start, existing, slot: fromSlot, child } = editor.connection
const parent = ref(start)
const menus = editor.fileList.filter(f => isBranch(f.path))
const mode = ref<'menu' | 'shop' | 'link'>(existing || child ? 'link' : 'menu')
const target = ref(existing?.target || child || '')
const name = ref(existing?.label ?? '')
const icon = ref(existing?.icon || 'BOOK')
const id = ref('')
const rows = ref(3)
const back = ref(!existing)
const paged = ref(false)
const slot = ref(-1)
const picking = ref(false)
const error = ref('')
const targets = computed(() =>
  editor.fileList.filter(
    f => isNode(f.path) && f.path !== parent.value && !editor.graph.reaches(f.path, parent.value),
  ),
)
const positions = computed(() => {
  try {
    return entranceSlots(editor.files, parent.value, existing)
  } catch {
    return []
  }
})
const chosen = computed(() => positions.value.find(s => s.index === slot.value))
const same = computed(() => existing?.parent === parent.value)
const current = computed(() => editor.fileList.find(f => f.path === target.value))
const menu = computed(() => editor.fileList.find(f => f.path === parent.value))

function selectIcon(material: string) {
  icon.value = material
  picking.value = false
}

function close() {
  editor.modal = ''
}

function refresh() {
  if (!existing && current.value) {
    icon.value = current.value.icon
    name.value = current.value.name
  }
}

watch(
  positions,
  values => {
    slot.value = values.find(v => v.index === fromSlot)?.index ?? values[0]?.index ?? -1
  },
  { immediate: true },
)
watch(mode, value => {
  error.value = ''
  if (value === 'link') {
    refresh()
  } else {
    name.value = ''
    icon.value = value === 'shop' ? 'CHEST' : 'BOOK'
    rows.value = value === 'shop' ? 6 : 3
  }
})
watch(parent, () => {
  error.value = ''
  if (existing) {
    back.value = !same.value
  } else if (!targets.value.some(f => f.path === target.value)) {
    target.value = ''
  }
})

function save() {
  try {
    const files = [...editor.files]
    let dest = target.value
    if (mode.value !== 'link') {
      const next = id.value.trim()
      if (!safeFileId(next)) {
        throw new Error(t('ID 仅支持文字、数字、下划线或短横线。'))
      }
      const create = paged.value ? pagedShop : shopFile
      const file =
        mode.value === 'menu'
          ? menuFile(next, name.value.trim(), rows.value, [])
          : create(next, name.value.trim(), rows.value)
      if (
        files.some(
          f =>
            isShop(f.path) === isShop(file.path) &&
            isNode(f.path) &&
            fileId(f.path).toLowerCase() === next.toLowerCase(),
        )
      ) {
        throw new Error(t('此 ID 已存在，选择「关联已有」可使用现有文件。'))
      }
      dest = file.path
      files.push(file)
    }
    const next = connect(files, {
      parent: parent.value,
      target: dest,
      icon: icon.value,
      slot: slot.value,
      name: name.value,
      back: back.value,
      original: existing,
    })
    editor.applyProject(next, dest, 'visual')
    editor.notify(t('已更新入口 · {0} › {1}', menu.value?.name, name.value))
  } catch (e) {
    error.value = messageOf(e)
  }
}

function remove() {
  if (!existing) return
  try {
    const next = unlink(editor.files, existing)
    editor.ask(
      t('移除此入口？'),
      t('仅移除上级菜单中的入口按钮，保留「{0}」的文件与其他入口。', current.value?.name),
      t('移除入口'),
      () => {
        editor.applyProject(next, existing.parent, 'visual')
      },
    )
  } catch (e) {
    error.value = messageOf(e)
  }
}
</script>

<template>
  <DialogShell :title="existing ? t('管理菜单入口') : t('添加下级')" @close="close">
    <form id="connect-menu" @submit.prevent="save" class="form-stack">
      <div class="segmented" v-if="!existing">
        <button type="button" :aria-pressed="mode === 'menu'" @click="mode = 'menu'">
          {{ t('新建子菜单') }}
        </button>
        <button type="button" :aria-pressed="mode === 'shop'" @click="mode = 'shop'">
          {{ t('新建商店') }}
        </button>
        <button type="button" :aria-pressed="mode === 'link'" @click="mode = 'link'">
          {{ t('关联已有') }}
        </button>
      </div>
      <label class="prop-field">
        {{ t('上级菜单') }}
        <select v-model="parent" :aria-label="t('上级菜单')">
          <option
            v-for="f in menus"
            :key="f.path"
            :value="f.path"
            :disabled="!!existing && editor.graph.reaches(existing.target, f.path)"
          >
            {{ f.name }} · {{ fileId(f.path) }}
          </option>
        </select>
      </label>
      <label v-if="mode === 'link'" class="prop-field">
        {{ t('目标菜单或商店') }}
        <select
          v-model="target"
          :disabled="!!existing"
          @change="refresh"
          :aria-label="t('目标菜单或商店')"
        >
          <option value="" disabled>{{ t('选择目标') }}</option>
          <option v-for="f in targets" :key="f.path" :value="f.path">
            {{ isShop(f.path) ? t('商店') : t('菜单') }} · {{ f.name }} / {{ fileId(f.path) }}
          </option>
        </select>
      </label>
      <div v-else class="pair">
        <label class="prop-field">
          {{ t('文件 ID') }}
          <input
            v-model="id"
            autofocus
            :placeholder="mode === 'shop' ? 'tools' : 'category'"
            spellcheck="false"
          />
        </label>
        <label class="prop-field">
          {{ t('布局大小') }}
          <select v-model="rows">
            <option
              v-for="n in 6"
              :key="n"
              :value="n"
              :disabled="mode === 'shop' && paged && n < 2"
            >
              9 × {{ n }}
            </option>
          </select>
        </label>
      </div>
      <div class="link-details">
        <button
          type="button"
          class="item-frame"
          :title="t('选择入口图标')"
          :aria-label="t('选择入口图标')"
          @click="picking = true"
        >
          <ItemArt :item="editor.saved.get(icon) ?? icon" />
        </button>
        <label class="prop-field">
          {{ t('入口名称') }}
          <input v-model="name" :placeholder="t('例如：武器与工具')" />
        </label>
        <label class="prop-field">
          {{ t('入口槽位') }}
          <select v-model="slot" :disabled="!positions.length" :aria-label="t('入口槽位')">
            <option v-if="!positions.length" :value="-1">{{ t('无空位') }}</option>
            <option v-for="p in positions" :key="p.index" :value="p.index">
              #{{ p.index }} {{ p.original ? t('原位置') : p.filler ? t('装饰格') : '' }}
            </option>
          </select>
        </label>
      </div>
      <small v-if="chosen?.filler">{{ t('此槽位为装饰玻璃板，添加入口将替换该玻璃板。') }}</small>
      <p v-if="!positions.length" class="notice bad">
        {{ t('上级菜单没有可用槽位。请先增加布局行数或清空槽位。') }}
      </p>
      <label class="setting-row" v-if="mode === 'shop'">
        {{ t('自动分页') }}
        <input type="checkbox" class="switch" v-model="paged" @change="rows = Math.max(2, rows)" />
      </label>
      <label class="setting-row">
        {{ t('添加或更新返回上级按钮') }}
        <input type="checkbox" class="switch" v-model="back" />
      </label>
      <small>{{ t('入口将写入上级菜单。返回按钮优先打开玩家上次访问的菜单。') }}</small>
      <p v-if="error" class="notice bad" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <button v-if="existing" class="link push" @click="remove">{{ t('移除入口') }}</button>
      <button class="btn" @click="close">{{ t('取消') }}</button>
      <button class="btn purple" type="submit" form="connect-menu" :disabled="!positions.length">
        {{ existing ? t('保存入口') : t('添加下级') }}
      </button>
    </template>
  </DialogShell>
  <MaterialPicker
    v-if="picking"
    :title="t('选择入口图标')"
    @close="picking = false"
    @pick="selectIcon"
  />
</template>

<style scoped>
.link-details {
  display: grid;
  align-items: end;
  gap: 12px;
  grid-template-columns: 60px minmax(0, 1fr) 112px;
}
.link-details .item-frame {
  width: 60px;
  height: 60px;
}
.link-details .item-frame:hover {
  border-color: var(--gold);
}
@media (max-width: 480px) {
  .link-details {
    grid-template-columns: 50px minmax(0, 1fr) 88px;
    gap: 8px;
  }
  .link-details .item-frame {
    width: 50px;
    height: 50px;
  }
  .link-details select {
    padding-inline: 3px;
  }
}
</style>
