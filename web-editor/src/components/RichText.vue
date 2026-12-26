<script setup lang="ts">
import { richText } from '../lib/text.ts'

defineProps<{ text: string }>()
</script>

<template>
  <span>
    <span
      v-for="(part, i) of richText(text)"
      :key="i"
      :style="{
        color: part.color,
        fontWeight: part.bold ? 700 : undefined,
        fontStyle: part.italic ? 'italic' : undefined,
      }"
    >
      {{ part.text }}
    </span>
  </span>
</template>
