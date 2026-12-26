<script setup lang="ts">
import { computed, provide, ref, shallowRef, watch } from 'vue'
import { analyze, useWorkspace } from '../workspace.ts'
import { child, str } from '../lib/yaml.ts'
import { companion, fileId, fileName, isMenu, isShop } from '../lib/files.ts'
import { entryTooltip } from '../lib/game.ts'
import { scrollTooltip } from '../lib/tooltip.ts'
import { catalog } from '../lib/catalog.ts'
import { languageId, t } from '../lib/i18n.ts'
import { gameLanguage, localize, plain } from '../lib/text.ts'
import { entryName, type Slot } from '../lib/inventory.ts'
import {
  createSession,
  previewSlots,
  resultLore,
  searchProducts,
  sessionKey,
} from '../lib/preview.ts'
import GameSurface from './GameSurface.vue'
import GameTabs from './GameTabs.vue'
import Icon from './Icon.vue'
import ItemArt from './ItemArt.vue'
import RichText from './RichText.vue'
import DialogShell from './DialogShell.vue'

const editor = useWorkspace()
const session = createSession()
provide(sessionKey, session)
const languages = [
  ...new Set(
    [...editor.files.map(file => file.path), ...Object.keys(catalog.stock)]
      .filter(path => path.startsWith('languages/'))
      .map(fileId),
  ),
].sort()
const client = ref(languages.includes(languageId.value) ? languageId.value : 'en_US')
const file = computed(() => editor.files.find(f => f.path === 'languages/' + client.value + '.yml'))
const language = computed(() => file.value && companion(editor.files, file.value.path))
const dictionary = computed(() =>
  gameLanguage(client.value, language.value, str(child(editor.config, 'config-files').language)),
)
const translate = (text: string) => localize(text, dictionary.value)
const active = shallowRef({ board: editor.inv!, title: editor.title, path: editor.path })
const board = computed(() => active.value.board)
const trail = shallowRef<{ view: typeof active.value; page: number; index: number }[]>([])
const page = ref(editor.page)
const ore = computed(() => editor.presentation === 'dialog' && board.value.dialogLayout === 'ore')
const shops = computed(() =>
  editor.files.filter(f => isShop(f.path)).flatMap(f => analyze(f, editor.files).inv ?? []),
)
const results = computed(() => {
  if (board.value.menu['menu-type'] === 'favourite') return session.state.favorites
  if (board.value.menu['menu-type'] !== 'search' || !session.state.keywords) return []
  const onlyListed = child(editor.config, 'secret-shop-items')['require-display-in-menu'] !== false
  return searchProducts(
    shops.value,
    session.state.keywords,
    editor.presentation,
    dictionary.value,
    onlyListed,
    client.value,
  )
})
const slots = computed(() =>
  previewSlots(
    board.value,
    page.value,
    editor.presentation,
    client.value,
    results.value,
    session.state.editing,
  ),
)
const selected = ref(editor.index)
const stack = computed(() => {
  const slot = slots.value[selected.value]
  if (!slot?.entry || editor.presentation !== 'inventory') {
    return
  }
  return entryTooltip(
    slot.entry,
    slot.origin ?? board.value,
    editor.files,
    editor.config,
    dictionary.value,
    {
      language: client.value,
      version: editor.componentVersion,
      advanced: editor.advancedTooltips,
      extra: resultLore(slot, board.value.menu, dictionary.value, session.state.editing),
    },
  )
})
watch(active, () => {
  session.state.keywords = ''
  session.state.editing = false
})
const tooltip = shallowRef<Record<string, string>>()
const tipBox = ref<HTMLElement>()
watch([active, page, () => editor.presentation], () => {
  tooltip.value = undefined
})

function point(event: Event, slot: number) {
  selected.value = slot
  const el = event.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const area = el.closest('.game-surface')!.getBoundingClientRect()
  const x = rect.x - area.x + rect.width / 2
  const y = rect.y - area.y
  const right = x > area.width / 2
  const offset = (right ? area.width - x : x) + rect.width / 2
  tooltip.value = {
    [right ? 'right' : 'left']: offset + 'px',
    top: Math.max(6, y - 10) + 'px',
    maxWidth: area.width - offset - 7 + 'px',
    '--remaining': area.height - Math.max(6, y - 10) - 8 + 'px',
  }
}

function flip(delta: number) {
  page.value = Math.min(Math.max(0, page.value + delta), board.value.pages - 1)
  selected.value = slots.value.findIndex(slot => slot.entry?.kind === 'product')
}

function back() {
  const previous = trail.value.at(-1)
  if (!previous) return
  trail.value = trail.value.slice(0, -1)
  active.value = previous.view
  page.value = previous.page
  selected.value = previous.index
}

function navigate(id: string, shop: boolean) {
  const file = editor.files.find(
    f =>
      fileId(f.path) === id &&
      (shop ? isShop(f.path) : isMenu(f.path) && !f.path.includes('/shop_menu_templates/')),
  )
  if (!file)
    return editor.notify(
      t('请先导入{0}「{1}」再预览跳转。', shop ? t('商店') : t('菜单'), id),
      true,
    )
  const result = analyze(file, editor.files)
  if (!result.inv || !result.parsed)
    return editor.notify(t('请先修正 {0} 的配置。', file.path), true)
  const prior = trail.value.findIndex(step => step.view.path === file.path)
  if (prior >= 0) {
    trail.value = trail.value.slice(0, prior)
  } else if (file.path !== active.value.path) {
    trail.value = [...trail.value, { view: active.value, page: page.value, index: selected.value }]
  }
  active.value = {
    board: result.inv,
    title: fileName(file, result.parsed.root, dictionary.value),
    path: file.path,
  }
  page.value = 0
  selected.value = slots.value.findIndex(slot => slot.entry?.kind === 'product')
}

function click(slot: Slot) {
  selected.value = slot.index
  const entry = slot.entry
  if (!entry) return
  if (entry.path[0] === 'edit-mode-item') {
    session.state.editing = !session.state.editing
    return
  }
  if (entry.config['action-type'] === 'clear-search') {
    session.state.keywords = ''
  }
  if (entry.kind === 'previous') return flip(-1)
  if (entry.kind === 'next') return flip(1)
  if (entry.kind !== 'button') return
  const actions = child(entry.config, 'actions')
  const ids = entry.fieldOrder.actions.length ? entry.fieldOrder.actions : Object.keys(actions)
  for (const id of ids) {
    const action = child(actions, id)
    if (action.type === 'close') {
      editor.modal = ''
      return
    }
    if (action.type === 'shop_menu') return navigate(str(action.shop), true)
    if (action.type === 'open_menu') return navigate(str(action.menu), false)
    if (action.type === 'back') {
      if (trail.value.length) {
        back()
      } else if (action.menu) {
        navigate(str(action.menu), false)
      } else if (action.shop) {
        navigate(str(action.shop), true)
      }
      return
    }
  }
}
</script>

<template>
  <DialogShell :title="board.shop ? t('商店预览') : t('菜单预览')" wide @close="editor.modal = ''">
    <template #tools>
      <select v-model="client" class="preview-locale" :aria-label="t('预览语言')">
        <option v-for="id of languages" :key="id" :value="id">{{ id }}</option>
      </select>
    </template>
    <div class="preview">
      <small v-if="file && !language" class="notice bad">
        {{ t('语言文件存在错误，暂用默认名称。') }}
      </small>
      <div class="preview-controls">
        <GameTabs />
        <label v-if="editor.presentation === 'inventory'" class="toggle-label tooltip-toggle">
          <input v-model="editor.advancedTooltips" type="checkbox" class="switch" />
          {{ t('高级提示框') }}
        </label>
      </div>
      <GameSurface
        :board="board"
        :slots="slots"
        :selected="selected"
        :page="page"
        :name="active.title"
        :dictionary="dictionary"
        :client="client"
        preview
        backpack
        @choose="click"
        @point="selected = $event.index"
      >
        <div
          class="preview-slots"
          @wheel="scrollTooltip($event, tipBox)"
          @mouseleave="tooltip = undefined"
          @focusout="tooltip = undefined"
        >
          <button
            v-for="s of slots"
            :key="s.index"
            :class="{ focused: s.index === selected }"
            :aria-label="
              s.entry
                ? plain(translate(s.entry.name)) || entryName(s.entry)
                : t('空槽 {0}', s.index)
            "
            @mouseenter="point($event, s.index)"
            @focus="point($event, s.index)"
            @click="click(s)"
          >
            <ItemArt
              v-if="s.entry"
              :item="s.entry.item"
              :amount="str(s.entry.display.amount ?? s.entry.amount, '1')"
            />
          </button>
        </div>
        <template #overlay>
          <div
            v-if="tooltip && stack"
            :key="selected"
            ref="tipBox"
            class="game-tooltip chest-tip"
            :style="tooltip"
          >
            <RichText :text="stack.name" />
            <div v-for="(line, i) of stack.lines" :key="i" class="game-lore">
              <RichText :text="line" />
            </div>
          </div>
        </template>
      </GameSurface>
      <div v-if="(board.pages > 1 && !ore) || trail.length" class="pager">
        <button v-if="trail.length" class="btn back-btn" @click="back">
          <Icon name="chevron-left" :size="17" />
          {{ t('返回上级') }}
        </button>
        <template v-if="board.pages > 1 && !ore">
          <button class="icon-btn" :aria-label="t('上一页')" :disabled="!page" @click="flip(-1)">
            <Icon name="chevron-left" />
          </button>
          {{ page + 1 }} / {{ board.pages }}
          <button
            class="icon-btn"
            :aria-label="t('下一页')"
            :disabled="page >= board.pages - 1"
            @click="flip(1)"
          >
            <Icon name="chevron-right" />
          </button>
        </template>
      </div>
      <small v-if="editor.toast && !editor.toastError" class="preview-response" role="status">
        {{ editor.toast }}
      </small>
      <small v-else-if="ore">{{ t('按 Ore 布局预览，实际纹理由客户端资源包决定。') }}</small>
      <small v-else-if="board.menu['menu-type'] === 'search'">
        {{ t('搜索范围为当前项目，不计算玩家权限和动态条件。') }}
      </small>
      <small v-else-if="board.menu['menu-type'] === 'favourite'">
        {{ t('收藏记录仅在本次预览中有效。') }}
      </small>
      <small v-else>{{ t('预览支持菜单跳转，不执行交易或命令。') }}</small>
    </div>
  </DialogShell>
</template>
