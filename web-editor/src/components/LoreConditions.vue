<script setup lang="ts">
import { computed, useId } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { t } from '../lib/i18n.ts'
import type { LoreCondition } from '../lib/game.ts'
import { fileId } from '../lib/files.ts'
import { lookup } from '../lib/text.ts'
import { section } from '../lib/yaml.ts'
import Icon from './Icon.vue'

const conditions = defineModel<LoreCondition[]>({ required: true })
const editor = useWorkspace()
const listId = useId()
const symbols = computed<Record<string, string>>(() => ({
  a: t('有购买价格'),
  b: t('有出售价格'),
  c: t('每位玩家') + ' · ' + t('购买上限'),
  d: t('全服') + ' · ' + t('购买上限'),
  e: t('每位玩家') + ' · ' + t('出售上限'),
  f: t('全服') + ' · ' + t('出售上限'),
  g: t('已达个人购买上限'),
  h: t('已达个人出售上限'),
  i: t('已达全服购买上限'),
  j: t('已达全服出售上限'),
  k: t('批量购买'),
  l: t('允许收藏'),
  m: t('全部出售'),
  n: t('可购买或出售'),
  o: t('收藏菜单'),
  p: t('批量购买界面'),
  q: t('非批量购买界面'),
  r: t('共享价格'),
  t: t('界面类型'),
  u: t('操作支持购买'),
  v: t('操作支持出售'),
  w: t('指定了点击动作'),
  x: t('基岩版'),
  y: 'Java',
  z: t('出售倍率'),
}))
const views = [
  'inventory',
  'dialog',
  'form',
  'item-action-list',
  'ore',
  'ore-hover',
  'arcmenu',
  'arcmenu-hover',
]
const shared = computed(() =>
  editor.files.filter(f => f.path.startsWith('shared_prices/')).map(f => fileId(f.path)),
)
const multipliers = computed(() =>
  Object.keys(section(lookup(editor.config, 'sell.multiplier.value-conditions'))),
)

function update(index: number, fields: Partial<LoreCondition>) {
  const next = conditions.value.slice()
  next[index] = { ...next[index], ...fields }
  conditions.value = next
}

function choose(event: Event, index: number) {
  const select = event.target as HTMLSelectElement
  const id = select.value
  const argument =
    id === 't'
      ? 'inventory'
      : id === 'r'
        ? ''
        : id === 'z'
          ? (multipliers.value[0] ?? '')
          : undefined
  if (index === conditions.value.length) {
    select.value = ''
    conditions.value = [...conditions.value, { id, argument, inverse: false }]
  } else {
    update(index, { id, argument })
  }
}

function selectedViews(condition: LoreCondition) {
  return (condition.argument ?? '')
    .toLowerCase()
    .split(',')
    .map(v => v.trim())
    .filter(Boolean)
}

function toggleView(index: number, view: string) {
  const selected = new Set(selectedViews(conditions.value[index]))
  if (selected.has(view)) {
    selected.delete(view)
  } else {
    selected.add(view)
  }
  if (selected.size) {
    update(index, { argument: Array.from(selected).join(',') })
  }
}
</script>

<template>
  <div class="lore-conditions">
    <div class="row-spread">
      <strong>{{ conditions.length ? t('同时满足以下条件') : t('始终显示') }}</strong>
      <select
        class="add-condition"
        :aria-label="t('添加条件')"
        @change="choose($event, conditions.length)"
      >
        <option disabled selected value="">＋ {{ t('添加条件') }}</option>
        <option v-for="(label, id) in symbols" :key="id" :value="id">
          {{ label }} · @{{ id }}
        </option>
      </select>
    </div>
    <div v-for="(c, i) in conditions" :key="i" class="symbol">
      <div class="symbol-main">
        <select :value="c.id" :aria-label="t('条件') + ' ' + (i + 1)" @change="choose($event, i)">
          <option v-if="!symbols[c.id]" :value="c.id">@{{ c.id }}</option>
          <option v-for="(label, id) in symbols" :key="id" :value="id">
            {{ label }} · @{{ id }}
          </option>
        </select>
        <label class="toggle-label">
          <input
            type="checkbox"
            :checked="c.inverse"
            @change="update(i, { inverse: !c.inverse })"
          />
          {{ t('取反') }}
        </label>
        <button
          class="icon-btn"
          :title="t('移除')"
          :aria-label="t('移除') + ' ' + (i + 1)"
          @click="conditions = conditions.filter((_, n) => n !== i)"
        >
          <Icon name="trash" :size="16" />
        </button>
      </div>
      <div v-if="c.id === 't'" class="views">
        <button
          v-for="view in views"
          :key="view"
          :aria-pressed="selectedViews(c).includes(view)"
          @click="toggleView(i, view)"
        >
          {{ view === 'inventory' ? t('箱子') : view === 'form' ? 'FormUI' : view }}
        </button>
      </div>
      <input
        v-else-if="c.id === 'r' || c.id === 'z'"
        :list="listId + c.id"
        :aria-label="symbols[c.id] + ' ID'"
        :placeholder="c.id === 'r' ? t('多个 ID 用逗号分隔，留空匹配全部') : t('出售倍率') + ' ID'"
        :value="c.argument"
        @input="update(i, { argument: ($event.target as HTMLInputElement).value })"
      />
    </div>
    <datalist :id="listId + 'r'">
      <option v-for="id in shared" :key="id" :value="id" />
    </datalist>
    <datalist :id="listId + 'z'">
      <option v-for="id in multipliers" :key="id" :value="id" />
    </datalist>
  </div>
</template>

<style scoped>
.lore-conditions,
.symbol {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 7px;
  font-size: 14px;
}
.lore-conditions .row-spread {
  flex-wrap: wrap;
}
.symbol-main,
.views {
  display: flex;
  align-items: center;
  gap: 6px;
}
.symbol-main select {
  flex: 1;
  min-width: 0;
}
.symbol-main label {
  white-space: nowrap;
  font-size: 13px;
}
.symbol-main input {
  accent-color: var(--accent);
}
.lore-conditions select,
.symbol > input {
  height: 32px;
  font-size: 14px;
}
.add-condition {
  color: var(--accent-hi);
  width: auto;
  max-width: 52%;
}
.views {
  flex-wrap: wrap;
  gap: 4px;
}
.views button {
  padding: 4px 7px;
  font: 13px var(--mono);
  color: var(--soft);
  border: 1px solid var(--line);
  border-radius: 4px;
}
.views button[aria-pressed='true'] {
  background: #483b70;
  color: white;
  border-color: var(--accent);
}
</style>
