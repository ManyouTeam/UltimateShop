<script setup lang="ts">
import { richText } from '../lib/text.ts'

defineProps<{ text: string }>()
</script>

<template>
  <span class="rich-text">
    <span
      v-for="(part, i) of richText(text)"
      :key="i"
      :style="{
        color: part.color,
        fontWeight: part.bold ? 700 : undefined,
        fontStyle: part.italic ? 'italic' : undefined,
        textDecorationLine: [part.underlined && 'underline', part.strikethrough && 'line-through']
          .filter(Boolean)
          .join(' '),
      }"
    >
      {{ part.text }}
    </span>
  </span>
</template>

<style scoped>
.rich-text {
  font-synthesis: weight style;
}
</style>
