<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const pane = ref<HTMLElement>()
const body = ref<HTMLElement>()
const ratio = ref(1)
const top = ref(0)
let observer: ResizeObserver
let grip = 0

function measure() {
  // A scroll event can arrive just after a screen change unmounted the pane.
  const el = pane.value
  if (!el) return
  ratio.value = el.clientHeight / Math.max(1, el.scrollHeight)
  top.value = el.scrollTop / Math.max(1, el.scrollHeight)
}

function drag(event: PointerEvent) {
  const rail = event.currentTarget as HTMLElement
  if (!rail.hasPointerCapture(event.pointerId)) return
  const bounds = rail.getBoundingClientRect()
  pane.value!.scrollTop =
    ((event.clientY - bounds.top - grip) / bounds.height) * pane.value!.scrollHeight
}

function grab(event: PointerEvent) {
  const rail = event.currentTarget as HTMLElement
  const thumb = rail.firstElementChild!.getBoundingClientRect()
  grip = event.target === rail ? thumb.height / 2 : event.clientY - thumb.top
  rail.setPointerCapture(event.pointerId)
  drag(event)
}

onMounted(() => {
  observer = new ResizeObserver(measure)
  observer.observe(pane.value!)
  observer.observe(body.value!)
  measure()
})
onBeforeUnmount(() => observer.disconnect())
</script>

<template>
  <div class="game-scroll">
    <div ref="pane" class="game-content" @scroll="measure">
      <div class="game-page" ref="body"><slot /></div>
    </div>
    <div
      v-if="ratio < 1"
      class="mc-rail"
      aria-hidden="true"
      @pointerdown.prevent="grab"
      @pointermove="drag"
    >
      <div :style="{ top: top * 100 + '%', height: ratio * 100 + '%' }" />
    </div>
  </div>
</template>
