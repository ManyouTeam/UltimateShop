<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { detected, languages, locale, preference, setLocale, t } from '../lib/i18n.ts'
import Icon from './Icon.vue'

const active = computed(() => languages.find(option => option.tag === locale.value)!)
const browser = computed(() => languages.find(option => option.tag === detected.value)!)
const anchor = ref<HTMLButtonElement>()
const menu = ref<HTMLElement>()
const open = ref(false)

function close(focus = false) {
  open.value = false
  document.removeEventListener('pointerdown', outside)
  if (focus) {
    anchor.value?.focus()
  }
}

function outside(event: Event) {
  if (!anchor.value?.parentElement?.contains(event.target as Node)) {
    close()
  }
}

function focusOut(event: FocusEvent) {
  if (event.relatedTarget && !anchor.value?.parentElement?.contains(event.relatedTarget as Node)) {
    close()
  }
}

async function show() {
  open.value = true
  document.addEventListener('pointerdown', outside)
  await nextTick()
  menu.value?.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus()
}

function select(tag: string) {
  setLocale(tag)
  close(true)
}

function keyDown(event: KeyboardEvent) {
  const options = [...menu.value!.querySelectorAll('button')]
  const index = options.indexOf(event.target as HTMLButtonElement)
  let next: number
  switch (event.key) {
    case 'ArrowDown':
      next = (index + 1) % options.length
      break
    case 'ArrowUp':
      next = (index + options.length - 1) % options.length
      break
    case 'Home':
      next = 0
      break
    case 'End':
      next = options.length - 1
      break
    case 'Escape':
      return close(true)
    default:
      return
  }
  event.preventDefault()
  options[next].focus()
}

onBeforeUnmount(() => close())
</script>

<template>
  <div class="language-menu" @focusout="focusOut">
    <button
      class="language-switch"
      ref="anchor"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="t('界面语言')"
      :title="t('界面语言') + ' · ' + active.name"
      @click="open ? close() : show()"
      @keydown.down.prevent="show"
      @keydown.up.prevent="show"
    >
      <Icon name="globe" :size="17" />
      <span>{{ active.code }}</span>
      <Icon name="chevron-down" :size="12" />
    </button>
    <div
      v-if="open"
      class="languages panel scroll"
      ref="menu"
      role="menu"
      :aria-label="t('界面语言')"
      @keydown.stop="keyDown"
    >
      <button
        role="menuitemradio"
        :aria-checked="preference === 'auto'"
        tabindex="-1"
        @click="select('auto')"
      >
        <span>{{ t('跟随浏览器') }}</span>
        <small :lang="browser.tag">{{ browser.name }}</small>
        <Icon v-if="preference === 'auto'" name="check" :size="16" />
      </button>
      <button
        v-for="option in languages"
        :key="option.tag"
        :lang="option.tag"
        role="menuitemradio"
        :aria-checked="preference === option.tag"
        tabindex="-1"
        @click="select(option.tag)"
      >
        <span>{{ option.name }}</span>
        <Icon v-if="preference === option.tag" name="check" :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.language-menu {
  position: relative;
  flex: none;
}
.language-switch {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  gap: 6px;
  padding: 0 8px;
  border: 1px solid #55536f;
  border-radius: 4px;
  background: #282840;
  color: #d6d2ec;
  font: 600 13px/1 var(--sans);
}
.language-switch:hover,
.language-switch[aria-expanded='true'] {
  border-color: var(--accent-hi);
  background: #3c375d;
  color: white;
}
.language-switch .icon:last-child {
  color: var(--muted);
}
.languages {
  position: absolute;
  z-index: 20;
  right: 0;
  top: calc(100% + 10px);
  width: 215px;
  padding: 5px;
  max-height: min(70svh, 490px);
  box-shadow:
    0 0 0 2px #111127,
    0 6px 0 #111127,
    0 15px 42px #090919a6;
}
.languages button {
  position: relative;
  display: block;
  width: 100%;
  padding: 9px 32px 9px 12px;
  text-align: left;
  font-size: 14px;
  color: var(--soft);
  border-radius: 3px;
}
.languages button:first-child {
  margin-bottom: 4px;
  border-bottom: 1px solid var(--line);
}
.languages button small {
  display: block;
  color: var(--accent-hi);
  font-size: 12px;
}
.languages button .icon {
  position: absolute;
  top: calc(50% - 8px);
  right: 11px;
  color: var(--gold);
}
.languages button[aria-checked='true'] {
  background: #443568;
  color: white;
}
.languages button:is(:focus-visible, :hover) {
  outline: 1px solid #ac8def;
  background: #3b3456;
  color: white;
}
@media (max-width: 1250px), (max-height: 800px) {
  .language-switch {
    height: 32px;
    padding: 0 6px;
    gap: 4px;
  }
}
@media (max-width: 1040px) {
  .language-switch span {
    display: none;
  }
}
@media (max-width: 560px) {
  .language-switch {
    width: 31px;
    height: 30px;
  }
  .language-switch .icon:last-child {
    display: none;
  }
  .languages {
    right: -60px;
  }
}
</style>
