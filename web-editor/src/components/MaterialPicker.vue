<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { categories, materials, minecraftVersion } from '../lib/materials.ts'
import DialogShell from './DialogShell.vue'
import Icon from './Icon.vue'
import ItemArt from './ItemArt.vue'

const editor = useWorkspace()
const props = defineProps<{ title?: string; search?: string }>()
const emit = defineEmits<{ pick: [id: string]; close: [] }>()
const query = ref(props.search ?? '')
const page = ref(0)
const perPage = 72
const category = ref('全部')
const content = ref<HTMLDivElement>()
const filters = editor.saved.size ? ['全部', '自定义', ...categories] : ['全部', ...categories]
const catalog = [...editor.saved.values(), ...materials]
const results = computed(() => {
  const search = query.value.toLowerCase().trim()
  return catalog.filter(
    item =>
      (category.value === '全部' || category.value === item.category) &&
      (item.id.toLowerCase().includes(search) || item.name.toLowerCase().includes(search)),
  )
})
const custom = computed(() => {
  const input = query.value.trim().replace(/^minecraft:/i, '')
  return (
    editor.saved.get(input)?.id ??
    catalog.find(m => m.id.toLowerCase() === input.toLowerCase())?.id ??
    input
  )
})
const canUse = computed(() => /^[a-zA-Z0-9][a-zA-Z0-9_:-]*$/.test(custom.value))
const pages = computed(() => Math.ceil(results.value.length / perPage))

function pick(id: string) {
  emit('pick', id)
}

function chooseMatch() {
  if (results.value.length === 1) {
    pick(results.value[0].id)
  } else if (
    canUse.value &&
    (!results.value.length || results.value.some(item => item.id === custom.value))
  ) {
    pick(custom.value)
  }
}

function resetScroll() {
  if (content.value) {
    content.value.scrollTop = 0
  }
}

watch([query, category], () => {
  page.value = 0
  resetScroll()
})
watch(page, resetScroll)
</script>

<template>
  <DialogShell :title="title || t('选择物品')" wide @close="emit('close')">
    <div class="picker-header">
      <label class="search-field">
        <Icon name="search" />
        <input
          type="search"
          autofocus
          :aria-label="t('查找材质')"
          v-model="query"
          :placeholder="t('输入名称或材质 ID')"
          @keydown.enter="chooseMatch"
        />
      </label>
      <slot name="tools" />
    </div>
    <slot />
    <nav class="categories" :aria-label="t('物品分类')">
      <button
        v-for="type of filters"
        :key="type"
        @click="category = type"
        :aria-pressed="category === type"
      >
        {{ t(type) }}
      </button>
    </nav>
    <div ref="content" class="library scroll">
      <button
        class="material-card"
        v-for="item of results.slice(page * perPage, (page + 1) * perPage)"
        :key="item.id"
        :title="item.id"
        @click="pick(item.id)"
      >
        <ItemArt :item="item" />
        <span>{{ item.name }}</span>
      </button>
      <p v-if="!results.length" class="no-items muted">
        {{ t('未找到匹配物品。可输入材质 ID（如 MUSIC_DISC_CAT）手动添加。') }}
      </p>
    </div>
    <div class="catalog-footer">
      <small>{{ t('{0} 种物品 · Java {1}', results.length, minecraftVersion) }}</small>
      <div v-if="pages > 1">
        <button
          class="icon-btn"
          :disabled="page === 0"
          :aria-label="t('上一页材质')"
          @click="page--"
        >
          <Icon name="chevron-left" />
        </button>
        {{ page + 1 }} / {{ pages }}
        <button
          class="icon-btn"
          :disabled="page + 1 === pages"
          :aria-label="t('下一页材质')"
          @click="page++"
        >
          <Icon name="chevron-right" />
        </button>
      </div>
    </div>
    <template #footer>
      <slot name="footer" />
      <button class="btn purple custom-material" v-if="canUse" @click="pick(custom)">
        {{ t('使用 {0}', custom) }}
      </button>
      <button class="btn" @click="emit('close')">{{ t('取消') }}</button>
    </template>
  </DialogShell>
</template>

<style scoped>
.catalog-footer,
.catalog-footer > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--soft);
}
.catalog-footer {
  margin-top: 12px;
}
.catalog-footer > div {
  font: 14px var(--mono);
}
</style>
