<script setup lang="ts">
import { material, type Material } from '../lib/materials.ts'

defineProps<{ item: Material | string; amount?: string; showOne?: boolean }>()
</script>

<template>
  <span class="item-art" aria-hidden="true">
    <img
      :src="typeof item === 'string' ? material(item).icon : item.icon"
      alt=""
      draggable="false"
    />
    <span
      v-if="
        amount && /^\d+$/.test(amount) && (Number(amount) > 1 || (showOne && Number(amount) === 1))
      "
      class="stack-count"
      :style="{ '--digits': amount.length }"
    >
      <i v-for="(digit, i) in amount" :key="i" :style="{ '--digit': digit }">{{ digit }}</i>
    </span>
  </span>
</template>
