import ui from './ui.en.ts'
import terms from './terms.en.ts'
import guides from './guides.en.ts'

// Source messages are the keys. Keep plugin IDs, user strings and YAML values out of this catalog.
const english: Record<string, string> = {
  ...guides,
  ...terms,
  ...ui,
  商店编辑器: 'Shop Editor',
}
export default english
