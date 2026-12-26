import { computed, ref } from 'vue'
import packs from '../../.cache/locales.json' with { type: 'json' }
import english from '../locales/en.ts'

interface Pack {
  name: string
  messages: Record<string, string>
}

const fallback = 'en-US'
const source = 'zh-CN'
const translations: Record<string, Pack> = {
  [source]: { name: '简体中文', messages: {} },
  [fallback]: { name: 'English', messages: english },
  ...packs,
}
export const languages = Object.entries(translations).map(([tag, pack]) => {
  const locale = new Intl.Locale(tag)
  return {
    tag,
    name: pack.name,
    code: locale.language.toUpperCase(),
    script: locale.maximize().script,
  }
})

// Visit preferences in order. A regional variant of the first preference
// beats an exact match for a lower-priority language.
export function matchLanguage(preferences: readonly string[]) {
  for (const input of preferences) {
    let requested: Intl.Locale
    try {
      requested = new Intl.Locale(input.replaceAll('_', '-'))
    } catch {
      continue
    }
    if (Object.hasOwn(translations, requested.baseName)) return requested.baseName
    const candidates = languages.filter(option => option.code === requested.language.toUpperCase())
    if (!candidates.length) {
      continue
    }
    const likely = requested.maximize()
    return (
      candidates.find(option => option.tag === likely.baseName)?.tag ??
      candidates.find(option => option.script === likely.script)?.tag ??
      candidates[0].tag
    )
  }
  return fallback
}

// Earlier releases persisted their initial locale, including the default.
// This key stores only an explicit choice, never an auto-detected result.
const storageKey = 'ultimateshop:web-editor:language-choice'
export const preference = ref('auto')
export const detected = ref(fallback)
export const locale = computed(() =>
  preference.value === 'auto' ? detected.value : preference.value,
)
export const languageId = computed(() => locale.value.replaceAll('-', '_'))

export function translateFor(language: string, message: string) {
  const tag = language.replaceAll('_', '-')
  if (tag === source) return message
  const pack = translations[tag]?.messages
  if (pack && Object.hasOwn(pack, message)) return pack[message]
  return Object.hasOwn(english, message) ? english[message] : message
}

// Substitute user values last so YAML strings never become translation keys.
export function t(message: string, ...values: unknown[]) {
  const text = translateFor(locale.value, message)
  return values.length
    ? text.replace(/\{(\d+)\}/g, (key, i) => (i < values.length ? String(values[i]) : key))
    : text
}

/** Keep lookup tables reactive without changing the keys used in YAML. */
export function localizedLabels<T extends Record<string, string>>(
  messages: T,
): Record<keyof T, string> {
  const labels: Record<string, string> = {}
  for (const [key, message] of Object.entries(messages)) {
    Object.defineProperty(labels, key, { enumerable: true, get: () => t(message) })
  }
  return labels as Record<keyof T, string>
}

function updateDocument() {
  document.documentElement.lang = locale.value
  document.title = 'UltimateShop · ' + t('商店编辑器')
}

export function setLocale(value: string) {
  preference.value = value === 'auto' ? value : matchLanguage([value])
  if (typeof document === 'undefined') return
  updateDocument()
  try {
    if (preference.value === 'auto') {
      localStorage.removeItem(storageKey)
    } else {
      localStorage.setItem(storageKey, preference.value)
    }
  } catch {
    /* A private browser can keep the preference in memory. */
  }
}

function readBrowser() {
  detected.value = matchLanguage(
    navigator.languages?.length ? navigator.languages : [navigator.language],
  )
  updateDocument()
}

export function initLocale() {
  let saved
  try {
    saved = localStorage.getItem(storageKey)
  } catch {
    /* Storage may be disabled. */
  }
  preference.value = saved && Object.hasOwn(translations, saved) ? saved : 'auto'
  readBrowser()
  window.addEventListener('languagechange', readBrowser)
}
