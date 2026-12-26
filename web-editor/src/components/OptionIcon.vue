<script setup lang="ts">
import { pixels } from '../lib/optionIcons.ts'

defineProps<{ name: string; type?: string; size?: number }>()
</script>

<template>
  <svg
    class="option-icon"
    aria-hidden="true"
    :width="size || 24"
    :height="size || 24"
    viewBox="0 0 16 16"
    shape-rendering="crispEdges"
  >
    <path v-for="[color, d] of pixels(name, type)" :key="color" :fill="color" :d="d" />
  </svg>
</template>

<style scoped>
.option-icon {
  flex: none;
  vertical-align: middle;
  filter: drop-shadow(1px 0 #161128) drop-shadow(-1px 0 #161128) drop-shadow(0 -1px #161128)
    drop-shadow(0 2px #110f24);
}
</style>
