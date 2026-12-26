<script setup lang="ts">
// Original monochrome controls on a 16 × 16 grid. Use the surrounding text
// colour so active, disabled and high contrast states stay in sync.
const icons = {
  globe:
    'M5 0h6v1h2v1h1v1h1v2h1v6h-1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2v-1H1v-2H0V5h1V3h1V2h1V1h2zM5 2H4v1H3v1H2v3h2V4h1zM7 2v2H6v3h4V4H9V2zM11 2v2h1v3h2V4h-1V3h-1V2zM2 9v3h1v1h1v1h1v-2H4V9zM6 9v3h1v2h2v-2h1V9zM12 9v3h-1v2h1v-1h1v-1h1V9z',
  move: 'M7 1h2v2h2v2H9v2h2V5h2v2h2v2h-2v2h-2V9H9v2h2v2H9v2H7v-2H5v-2h2V9H5v2H3V9H1V7h2V5h2v2h2V5H5V3h2z',
  eye: 'M5 2h6v1H5zM3 3h2v2H3zM11 3h2v2h-2zM2 5h1v2H2zM13 5h1v2h-1zM1 7h1v2H1zM14 7h1v2h-1zM2 9h1v2H2zM13 9h1v2h-1zM3 11h2v2H3zM11 11h2v2h-2zM5 13h6v1H5zM6 6h4v4H6z',
  store: 'M2 2h12v2H2zM1 5h14v3h-2V6h-2v2H9V6H7v2H5V6H3v2H1zM2 9h2v4h2V9h4v4h2V9h2v6H2z',
  'grid-2x2-2':
    'M1 1h6v6H1zM3 3v2h2V3zM9 1h6v6H9zM11 3v2h2V3zM1 9h6v6H1zM3 11v2h2v-2zM9 9h6v6H9zM11 11v2h2v-2z',
  'grid-3x3':
    'M1 1h14v14H1zM2 2v3h3V2zM6 2v3h4V2zM11 2v3h3V2zM2 6v4h3V6zM6 6v4h4V6zM11 6v4h3V6zM2 11v3h3v-3zM6 11v3h4v-3zM11 11v3h3v-3z',
  code: 'M4 4h2v2H4zM2 6h2v1H2zM1 7h2v2H1zM2 9h2v1H2zM4 10h2v2H4zM10 4h2v2h-2zM12 6h2v1h-2zM13 7h2v2h-2zM12 9h2v1h-2zM10 10h2v2h-2zM8 2h2v4H8zM7 6h2v4H7zM6 10h2v4H6z',
  upload: 'M7 1h2v2h2v2h2v2h-2V6H9v5H7V6H5v1H3V5h2V3h2zM1 10h2v3h10v-3h2v5H1z',
  download: 'M7 1h2v5h2V5h2v2h-2v2H9v2H7V9H5V7H3V5h2v1h2zM1 10h2v3h10v-3h2v5H1z',
  undo: 'M5 2h2v2H5zM3 4h2v1h7v2H5v1H3V7H1V5h2zM5 8h2v2H5zM12 7h2v5h-2zM6 12h6v2H6z',
  redo: 'M9 2h2v2H9zM11 4h2v1h2v2h-2v1h-2V7H4V5h7zM9 8h2v2H9zM2 7h2v5H2zM4 12h6v2H4z',
  close:
    'M2 2h2v2H2zM4 4h2v2H4zM6 6h4v4H6zM10 10h2v2h-2zM12 12h2v2h-2zM12 2h2v2h-2zM10 4h2v2h-2zM4 10h2v2H4zM2 12h2v2H2z',
  check: 'M1 8h2v2H1zM3 10h2v2H3zM5 12h2v2H5zM7 10h2v2H7zM9 8h2v2H9zM11 6h2v2h-2zM13 4h2v2h-2z',
  plus: 'M7 2h2v5h5v2H9v5H7V9H2V7h5z',
  minus: 'M2 7h12v2H2z',
  copy: 'M1 1h10v2H3v8H1zM5 5h10v10H5zM7 7v6h6V7z',
  trash: 'M6 1h4v2h5v2H1V3h5zM3 6h2v7h6V6h2v9H3zM7 6h2v5H7z',
  pencil:
    'M11 1h2v1h1v1h1v2h-2V4h-1V3h-1zM9 3h2v2H9zM11 5h2v2h-2zM7 5h2v2H7zM9 7h2v2H9zM5 7h2v2H5zM7 9h2v2H7zM3 9h2v2H3zM5 11h2v2H5zM1 11h2v2h2v2H1z',
  search:
    'M4 1h5v2H4zM2 3h2v1H2zM1 4h2v5H1zM9 3h2v1H9zM10 4h2v5h-2zM2 9h2v1H2zM4 10h5v2H4zM9 9h2v2H9zM11 11h2v2h-2zM13 13h2v2h-2z',
  'chevron-right': 'M5 3h2v2H5zM7 5h2v2H7zM9 7h2v2H9zM7 9h2v2H7zM5 11h2v2H5z',
  'chevron-left': 'M9 3h2v2H9zM7 5h2v2H7zM5 7h2v2H5zM7 9h2v2H7zM9 11h2v2H9z',
  'chevron-down': 'M3 5h2v2H3zM5 7h2v2H5zM7 9h2v2H7zM9 7h2v2H9zM11 5h2v2h-2z',
  'sliders-horizontal': 'M4 1h2v2h9v2H6v2H4V5H1V3h3zM10 9h2v2h3v2h-3v2h-2v-2H1v-2h9z',
  'settings-cog':
    'M6 1h4v2h2V2h2v3h-1v1h2v4h-2v2h1v2h-3v-1h-1v2H6v-2H5v1H2v-2h1v-2H1V6h2V5H2V2h2v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5zM7 7h2v2H7z',
  clock:
    'M4 1h8v1h2v2h1v8h-1v2h-2v1H4v-1H2v-2H1V4h1V2h2zM4 3v1H3v8h1v1h8v-1h1V4h-1V3zM7 4h2v4h2v2H7z',
  backpack:
    'M5 1h6v2h2v2h1v2h1v6h-2v2H3v-2H1V7h1V5h1V3h2zM7 2v1h2V2zM5 5v1H4v7h1V8h6v5h1V6h-1V5zM6 10v3h4v-3z',
  keyboard:
    'M1 3h14v10H1zM2 4v8h12V4zM3 5h2v1H3zM6 5h2v1H6zM9 5h2v1H9zM12 5h1v1h-1zM3 7h1v1H3zM5 7h2v1H5zM8 7h2v1H8zM11 7h2v1h-2zM5 10h6v1H5z',
  mouse: 'M5 1h6v1h2v12h-2v1H5v-1H3V2h2zM5 3v10h6V3zM7 4h2v3H7z',
  'circle-question':
    'M4 1h8v1h2v2h1v8h-1v2h-2v1H4v-1H2v-2H1V4h1V2h2zM4 2v1H3v1H2v8h1v1h1v1h8v-1h1v-1h1V4h-1V3h-1V2zM5 5h1V4h4v1h1v3H9v2H7V7h2V6H7v1H5zM7 11h2v2H7z',
  'circle-info': 'M2 2h12v12H2zM3 3v10h10V3zM7 4h2v2H7zM7 7h2v5H7z',
  'warning-diamond':
    'M6 1h4v2h2v2h2v2h1v2h-1v2h-2v2h-2v2H6v-2H4v-2H2V9H1V7h1V5h2V3h2zM7 4v5h2V4zM7 10v2h2v-2z',
  refresh:
    'M4 2h7v2H4zM11 4h2V2h2v6H9V6h2zM2 4h2v2H2zM1 6h1v2H1zM1 9h6v2H5v1H3v2H1zM5 12h7v2H5zM12 10h2v2h-2zM14 8h1v2h-1z',
  folder: 'M1 2h6v2h8v10H1zM3 5v1h10V5zM3 7v5h10V7z',
  'file-text': 'M3 1h8v2h2v12H3zM5 3v10h6V5H9V3zM6 7h4v1H6zM6 10h4v1H6z',
}
defineProps<{ name: keyof typeof icons; size?: number }>()
</script>

<template>
  <svg
    class="icon"
    aria-hidden="true"
    :width="size || 20"
    :height="size || 20"
    viewBox="0 0 16 16"
    fill="currentColor"
    fill-rule="evenodd"
    shape-rendering="crispEdges"
  >
    <path :d="icons[name]" />
  </svg>
</template>

<style scoped>
.icon {
  display: inline-block;
  flex: none;
  vertical-align: middle;
}
</style>
