<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref, nextTick, onUnmounted } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { entryName, visibleIn, type Slot } from '../lib/inventory.ts'
import { catalog } from '../lib/catalog.ts'
import { child, isSection } from '../lib/yaml.ts'
import { resize } from '../lib/edits.ts'
import { entryTooltip } from '../lib/game.ts'
import { itemTooltip, resolveItem, scrollTooltip } from '../lib/tooltip.ts'
import { materials, quickPicks, type Material } from '../lib/materials.ts'
import GameSurface from './GameSurface.vue'
import GameTabs from './GameTabs.vue'
import Icon from './Icon.vue'
import RichText from './RichText.vue'
import ItemArt from './ItemArt.vue'

const editor = useWorkspace()
const board = computed(() => editor.inv!)
const ore = computed(() => editor.presentation === 'dialog' && board.value.dialogLayout === 'ore')
const query = ref('')
const libraryPage = ref(0)
const dragging = ref(-1)
const over = ref(-1)
const hint = ref<{ name: string; lines: string[]; style: Record<string, string> }>()
const tooltip = ref<HTMLElement>()
let hintDelay: number
onUnmounted(clearHint)
const list = computed(() => {
  const search = query.value.trim().toLowerCase()
  if (!search) return quickPicks
  return [...editor.saved.values(), ...materials].filter(
    m => m.name.toLowerCase().includes(search) || m.id.toLowerCase().includes(search),
  )
})
const totalPages = computed(() => Math.max(1, Math.ceil(list.value.length / 9)))
const picks = computed(() => list.value.slice(libraryPage.value * 9, libraryPage.value * 9 + 9))

function step(n: number) {
  libraryPage.value = (libraryPage.value + totalPages.value + n) % totalPages.value
  clearHint()
}

function clearHint() {
  clearTimeout(hintDelay)
  hint.value = undefined
}

function showHint(event: MouseEvent, slot?: Slot, item?: Material) {
  clearHint()
  if (dragging.value >= 0 || (!slot?.entry && !item)) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const entry = slot?.entry
  hintDelay = window.setTimeout(() => {
    const right = rect.left > innerWidth / 2
    const offset = right ? innerWidth - rect.left : rect.right
    const options = { advanced: editor.advancedTooltips, version: editor.componentVersion }
    const tip = entry
      ? entryTooltip(entry, board.value, editor.files, editor.config, editor.dictionary, options)
      : itemTooltip(resolveItem({ material: item!.id }, editor.files), {
          ...options,
          fallback: item!.name,
          dictionary: editor.dictionary,
        })
    if (!tip) {
      return
    }
    if (item && (!options.advanced || editor.saved.has(item.id))) {
      tip.lines.push('&8' + item.id)
    }
    hint.value = {
      ...tip,
      style: {
        [right ? 'right' : 'left']: offset + 9 + 'px',
        top: rect.top + 'px',
        maxWidth: Math.min(420, innerWidth - offset - 20) + 'px',
      },
    }
    nextTick(() => {
      if (!hint.value || !tooltip.value) return
      const top = Math.min(rect.top, innerHeight - tooltip.value.offsetHeight - 12)
      hint.value.style.top = Math.max(12, top) + 'px'
    })
  }, 370)
}

function choose(slot: Slot) {
  clearHint()
  if (editor.moving) {
    editor.move(editor.index, slot)
    return
  }
  if (!slot.dynamic && ore.value && slot.entry) {
    editor.focusId(slot.entry.id)
  } else {
    editor.select(slot.index)
  }
  if (slot.entry) {
    if (window.matchMedia('(max-width: 740px)').matches) {
      document.querySelector('.inspector')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  } else if (slot.placeholder || slot.dynamic) {
    editor.openForm([...board.value.menuPath, 'layout'])
  } else {
    editor.openPicker('product', slot)
  }
}

function renderOptions() {
  const key = editor.presentation === 'dialog' ? 'dialog' : 'bedrock'
  const { menuPath, shop, settings, menu, templateId } = board.value
  const path = [...menuPath, key]
  const local = shop ? child(settings, 'menu-settings') : menu
  if (Object.hasOwn(local, key)) return editor.openForm(isSection(local[key]) ? path : menuPath)

  function create() {
    const initial =
      key === 'dialog'
        ? { enabled: true, layout: 'multi-action', columns: 2, 'button-width': 150 }
        : { enabled: true }
    if (editor.setField(path, menu[key] ?? initial)) {
      editor.openForm(path)
    }
  }

  if (shop && templateId && isSection(menu[key])) {
    const template = 'menus/shop_menu_templates/' + templateId + '.yml'
    editor.ask(
      t('选择配置范围'),
      t(
        '当前界面继承自模板「{0}」。编辑模板会影响引用该模板的商店。单独配置会将当前界面设置复制到此商店。',
        templateId,
      ),
      t('单独配置'),
      create,
      {
        label: t('编辑模板'),
        run() {
          if (editor.files.some(f => f.path === template)) {
            editor.choose(template)
          } else {
            editor.include([{ path: template, source: catalog.stock[template] }])
          }
          editor.openForm([key])
        },
      },
    )
    return
  }
  const label = key === 'dialog' ? 'Dialog' : 'FormUI'
  editor.ask(
    t('添加 {0} 配置？', label),
    t(
      '此操作仅为当前菜单启用 {0}。请确认服务器的 config.yml 已启用 {1}。',
      label,
      'menu.' + key + '.enabled',
    ),
    t('添加配置'),
    create,
  )
}

function start(event: DragEvent, slot?: Slot, item?: Material) {
  clearHint()
  if (!event.dataTransfer) return
  if (slot) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('application/x-slot', String(slot.index))
    dragging.value = slot.index
  }
  if (item) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('application/x-material', item.id)
  }
}

function end() {
  dragging.value = over.value = -1
  clearHint()
}

function drop(event: DragEvent, slot: Slot) {
  const from = event.dataTransfer?.getData('application/x-slot')
  const item = event.dataTransfer?.getData('application/x-material')
  if (from) {
    editor.move(Number(from), slot)
  } else if (item && (editor.saved.has(item) || materials.some(m => m.id === item))) {
    editor.place(item, slot)
  }
  end()
}

function quickAdd(item: Material) {
  clearHint()
  editor.place(item.id, editor.slot?.entry ? undefined : editor.slot)
}

function changeRows(event: Event) {
  const select = event.target as HTMLSelectElement
  const newSize = Number(select.value)
  const oldSize = board.value.layout.length
  const apply = () => editor.edit((doc, inv) => resize(doc, inv, newSize))
  if (newSize < oldSize) {
    select.value = String(oldSize)
    editor.ask(
      t('缩小商店布局？'),
      t('优先移除空行，必要时将已用槽位前移。保留所有商品和按钮。'),
      t('调整布局'),
      apply,
    )
  } else if (!apply()) {
    select.value = String(oldSize)
  }
}

function keyMove(event: KeyboardEvent, index: number) {
  const delta: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -9, ArrowDown: 9 }
  if (!delta[event.key]) return
  event.preventDefault()
  const next = index + delta[event.key]
  if (next < 0 || next >= board.value.layout.length) return
  if (event.shiftKey) {
    editor.move(index, editor.slots[next])
  } else {
    editor.select(next)
  }
  document.getElementById('slot-' + next)?.focus()
}
</script>

<template>
  <section class="workbench">
    <div class="panel board">
      <div class="board-head">
        <div class="title-block">
          <nav v-if="editor.ancestors.length" class="parents" :aria-label="t('上级菜单')">
            <template v-for="path in editor.ancestors" :key="path">
              <button @click="editor.choose(path, 'visual')">
                {{ editor.fileList.find(f => f.path === path)?.name }}
              </button>
              <Icon name="chevron-right" :size="12" />
            </template>
          </nav>
          <button
            class="shop-title"
            :title="board.shop ? t('商店设置') : t('菜单设置')"
            @click="editor.modal = 'shop'"
          >
            <h1>{{ editor.title }}</h1>
            <Icon name="pencil" :size="17" />
          </button>
        </div>
        <GameTabs />
        <div class="board-actions">
          <button
            class="icon-btn"
            :title="t('撤销 (Ctrl+Z)')"
            :aria-label="t('撤销')"
            :disabled="!editor.canUndo"
            @click="editor.travel()"
          >
            <Icon name="undo" />
          </button>
          <button
            class="icon-btn"
            :title="t('重做 (Ctrl+Shift+Z)')"
            :aria-label="t('重做')"
            :disabled="!editor.canRedo"
            @click="editor.travel(true)"
          >
            <Icon name="redo" />
          </button>
          <span class="divider"></span>
          <button class="btn preview-btn" @click="editor.modal = 'preview'">
            <Icon name="eye" :size="19" />
            {{ t('预览') }}
          </button>
        </div>
      </div>

      <div v-if="editor.moving" class="board-note">
        <Icon name="move" :size="17" />
        {{ t('请选择「{0}」的目标槽位', editor.selected ? entryName(editor.selected) : '') }}
        <button class="link" @click="editor.moving = false">{{ t('取消') }}</button>
      </div>
      <div v-else-if="board.warnings.length" class="board-note">
        <Icon name="circle-info" :size="17" />
        {{ board.warnings.join(' ') }}
        <button v-if="board.unplaced.length" class="link" @click="editor.modal = 'overview'">
          {{ t('查看') }}
        </button>
      </div>
      <GameSurface
        :board="board"
        :name="editor.title"
        :slots="editor.visibleSlots"
        :selected="editor.index"
        :page="editor.page"
        :backpack="editor.backpack"
        :dictionary="editor.dictionary"
        @choose="choose"
      >
        <div class="slot-grid" @mouseleave="clearHint" @wheel="scrollTooltip($event, tooltip)">
          <button
            v-for="cell of editor.slots"
            :key="cell.index"
            :id="'slot-' + cell.index"
            class="slot"
            :class="{
              'is-hidden':
                cell.entry && !visibleIn(cell.entry, 'inventory', board.menu, board.general),
              current: editor.index === cell.index,
              over: over === cell.index,
              dragging: dragging === cell.index,
              occupied: cell.entry,
            }"
            :draggable="!!cell.entry && !cell.dynamic"
            :aria-label="
              t(
                '槽位 {0} · {1}',
                cell.index,
                cell.entry ? entryName(cell.entry) : cell.placeholder || t('空'),
              )
            "
            :aria-pressed="editor.index === cell.index"
            @click="choose(cell)"
            @keydown="keyMove($event, cell.index)"
            @mouseenter="showHint($event, cell)"
            @mouseleave="clearHint"
            @dragstart="start($event, cell)"
            @dragend="end"
            @dragover.prevent="over = cell.index"
            @dragleave="over = -1"
            @drop.prevent="drop($event, cell)"
          >
            <ItemArt
              v-if="cell.entry"
              :item="cell.entry.item"
              :amount="String(cell.entry.display.amount ?? cell.entry.amount)"
            />
            <span v-else-if="cell.placeholder" class="marker" :title="cell.placeholder">
              {{ cell.token }}
            </span>
            <Icon v-else name="plus" class="ghost" :size="24" />
            <span v-if="editor.numbers" class="slot-no">{{ cell.index }}</span>
          </button>
        </div>
      </GameSurface>

      <div class="board-footer">
        <label class="size-select" :title="t('调整布局行数')">
          <Icon name="grid-3x3" :size="17" />
          <select
            :value="board.layout.length"
            :disabled="board.fallback"
            :aria-label="t('布局行数')"
            @change="changeRows"
          >
            <option v-for="n in 6" :key="n" :value="9 * n">9 × {{ n }}</option>
          </select>
          <Icon name="chevron-down" :size="14" />
        </label>
        <span class="divider"></span>
        <button class="item-count" @click="editor.modal = 'overview'">
          {{
            board.shop ? t('{0} 件商品', board.products.size) : t('{0} 个按钮', board.buttons.size)
          }}
        </button>
        <div v-if="board.pages > 1 && !ore" class="pager">
          <button
            class="icon-btn"
            :aria-label="t('上一页')"
            :disabled="!editor.page"
            @click="editor.goPage(editor.page - 1)"
          >
            <Icon name="chevron-left" :size="16" />
          </button>
          {{ editor.page + 1 }} / {{ board.pages }}
          <button
            class="icon-btn"
            :aria-label="t('下一页')"
            :disabled="editor.page >= board.pages - 1"
            @click="editor.goPage(editor.page + 1)"
          >
            <Icon name="chevron-right" :size="16" />
          </button>
        </div>
        <template v-if="editor.presentation === 'inventory'">
          <button
            class="icon-btn bag-toggle"
            :aria-pressed="editor.backpack"
            :title="t('显示玩家物品栏')"
            :aria-label="t('显示玩家物品栏')"
            @click="editor.backpack = !editor.backpack"
          >
            <Icon name="backpack" :size="18" />
          </button>
          <label class="toggle-label">
            {{ t('槽位编号') }}
            <input class="switch" v-model="editor.numbers" type="checkbox" />
          </label>
        </template>
        <button v-else class="link" @click="renderOptions">
          <Icon name="settings-cog" :size="16" />
          {{ t('界面设置') }}
        </button>
      </div>
    </div>

    <div class="panel palette">
      <div class="palette-head">
        <h2>
          <Icon name="backpack" :size="23" />
          {{ t('物品库') }}
        </h2>
        <label class="search-field">
          <Icon name="search" :size="17" />
          <input
            v-model="query"
            type="search"
            :placeholder="t('搜索物品…')"
            :aria-label="t('搜索物品')"
            @input="libraryPage = 0"
            @keydown.enter="editor.openPicker('product', undefined, query)"
          />
        </label>
        <button class="browse" @click="editor.openPicker('product', undefined, query)">
          {{ t('全部物品') }}
          <Icon name="chevron-right" :size="16" />
        </button>
      </div>
      <div class="palette-row" @mouseleave="clearHint" @wheel="scrollTooltip($event, tooltip)">
        <button
          class="icon-btn"
          :aria-label="t('上一组物品')"
          :disabled="totalPages < 2"
          @click="step(-1)"
        >
          <Icon name="chevron-left" />
        </button>
        <div v-if="picks.length" class="picks">
          <button
            v-for="item of picks"
            :key="item.id"
            :aria-label="t('添加{0}', item.name)"
            class="pick"
            draggable="true"
            @mouseenter="showHint($event, undefined, item)"
            @mouseleave="clearHint"
            @click="quickAdd(item)"
            @dragstart="start($event, undefined, item)"
            @dragend="end"
          >
            <ItemArt :item="item" />
          </button>
        </div>
        <button v-else class="no-results" @click="editor.openPicker('product', undefined, query)">
          {{ t('未找到物品，使用自定义材质 ID →') }}
        </button>
        <button
          class="icon-btn"
          :aria-label="t('下一组物品')"
          :disabled="totalPages < 2"
          @click="step(1)"
        >
          <Icon name="chevron-right" />
        </button>
      </div>
    </div>
    <Teleport to="body">
      <div
        v-if="hint && !editor.modal"
        ref="tooltip"
        class="game-tooltip hover-hint"
        :style="hint.style"
      >
        <RichText :text="hint.name" />
        <div class="game-lore" v-for="(line, index) in hint.lines" :key="index">
          <RichText :text="line" />
        </div>
      </div>
    </Teleport>
  </section>
</template>
