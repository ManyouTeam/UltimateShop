import { readdirSync, readFileSync } from 'node:fs'
import english from '../src/locales/en.ts'

// An editor pack is independent of a server YAML. Adding a pack never adds
// files to a user's project or overwrites a server-side translation.
const locales = new URL('../src/locales/', import.meta.url)
const resources = new URL('../../plugin/src/main/resources/languages/', import.meta.url)
export const editorPacks = {}
export const clientIds = new Set(
  readdirSync(resources)
    .filter(file => file.endsWith('.yml'))
    .map(file => file.slice(0, -4)),
)

function placeholders(text) {
  return (text.match(/\{\d+\}/g) ?? []).sort().join()
}

for (const file of readdirSync(locales)
  .filter(file => file.endsWith('.json'))
  .sort()) {
  const tag = new Intl.Locale(file.slice(0, -5)).baseName
  const pack = JSON.parse(readFileSync(new URL(file, locales), 'utf8'))
  if (
    tag + '.json' !== file ||
    tag === 'en-US' ||
    tag === 'zh-CN' ||
    !pack.name ||
    !pack.messages
  ) {
    throw new Error('Invalid locale pack: ' + file)
  }
  for (const [key, value] of Object.entries(pack.messages)) {
    if (!Object.hasOwn(english, key)) {
      throw new Error(file + ': unknown message: ' + key)
    }
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      placeholders(value) !== placeholders(english[key])
    ) {
      throw new Error(file + ': invalid translation or placeholders: ' + key)
    }
  }
  editorPacks[tag] = pack
  clientIds.add(tag.replaceAll('-', '_'))
}
