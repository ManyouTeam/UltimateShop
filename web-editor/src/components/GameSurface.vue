<script setup lang="ts">
import { languageId, translateFor } from '../lib/i18n.ts'
import { computed } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { str, type Section } from '../lib/yaml.ts'
import { localize } from '../lib/text.ts'
import type { Inventory, Slot } from '../lib/inventory.ts'
import GameScreen from './GameScreen.vue'
import RichText from './RichText.vue'

const props = defineProps<{
  board: Inventory
  slots: Slot[]
  selected: number
  page: number
  name: string
  dictionary?: Section
  preview?: boolean
  backpack?: boolean
  client?: string
}>()
const emit = defineEmits<{ choose: [slot: Slot]; point: [slot: Slot] }>()
const editor = useWorkspace()
const view = computed(() => editor.presentation)
const menu = computed(() => props.board.menu)
const rows = computed(() => props.slots.length / 9)

function translate(value: string) {
  return localize(
    value
      .replaceAll('{shop-name}', () => str(props.board.settings['shop-name'], props.name))
      .replaceAll('{shop-id}', () => props.board.shopId)
      .replaceAll('{page}', String(props.page + 1))
      .replaceAll('{max-page}', String(props.board.pages)),
    props.dictionary,
  )
}

const heading = computed(() => translate(str(menu.value.title, props.name)))
</script>

<template>
  <div
    class="game-surface"
    :lang="client?.replace('_', '-')"
    :class="[
      view === 'dialog' ? 'mc-dialog' : view,
      { 'game-preview': preview, 'with-player': backpack },
    ]"
    :style="{ '--rows': rows }"
  >
    <div v-if="view === 'inventory'" class="chest-menu">
      <div class="chest-title"><RichText :text="heading" /></div>
      <slot />
      <div v-if="backpack" class="bag-caption">
        {{ translateFor(client ?? languageId, '物品栏') }}
      </div>
    </div>
    <GameScreen
      v-else
      :heading="heading"
      :board="board"
      :slots="slots"
      :selected="selected"
      :page="page"
      :dictionary="dictionary"
      :client="client"
      :preview="preview"
      @choose="emit('choose', $event)"
      @point="emit('point', $event)"
    />
    <slot name="overlay" />
  </div>
</template>
