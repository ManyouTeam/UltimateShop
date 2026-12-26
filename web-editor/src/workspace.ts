import { computed, inject, markRaw, reactive, ref, shallowRef, watch, type InjectionKey } from 'vue'
import type { Document } from 'yaml'
import { catalog, scopeOf, stockRoot, stockTemplates, type Scope } from './lib/catalog.ts'
import { hierarchy, type Link } from './lib/hierarchy.ts'
import { followRename, referrers } from './lib/references.ts'
import { ensureSection } from './lib/formats.ts'
import type { FormatTarget } from './lib/formatTargets.ts'
import { localPrices, price } from './lib/prices.ts'
import { groupFor, type EntryGroup } from './lib/entryGroups.ts'
import { isItemField, sectionFor } from './lib/schema.ts'
import { members, replaceValue, valueAt } from './lib/structure.ts'
import { examples } from './lib/examples.ts'
import {
  companion,
  fileId,
  fileName,
  isMenu,
  isShop,
  isVisual,
  messageOf,
  savedItems,
  templateFor,
  type ConfigFile,
} from './lib/files.ts'
import {
  child,
  isSection,
  parse,
  readDocument,
  serialize,
  str,
  YamlInputError,
  type NodePath,
  type Parsed,
  type Section,
} from './lib/yaml.ts'
import {
  availableSlot,
  entryName,
  findEntry,
  inventory,
  type Inventory,
  type Presentation,
  type Slot,
} from './lib/inventory.ts'
import {
  addEntry,
  moveSlot,
  newButton,
  newProduct,
  placeExisting,
  removeEntry,
  replaceMaterial,
} from './lib/edits.ts'
import { gameLanguage } from './lib/text.ts'
import { languageId, t } from './lib/i18n.ts'
import { material } from './lib/materials.ts'

const storageKey = 'ultimateshop:web-editor:1'
type Dialog =
  | 'new'
  | 'shop'
  | 'picker'
  | 'import'
  | 'export'
  | 'preview'
  | 'help'
  | 'confirm'
  | 'fragment'
  | 'overview'
  | 'files'
  | 'config'
  | 'manage'
  | 'hierarchy'
  | ''
type Mode = 'visual' | 'form' | 'source'

interface Snapshot {
  files: ConfigFile[]
  path: string
  page: number
  index: number
  loose: string
}

interface Analysis {
  parsed?: Parsed
  inv?: Inventory
  error: string
  errorAt?: number
}

export function analyze(file: ConfigFile, files: ConfigFile[], document?: Document): Analysis {
  let parsed: Parsed | undefined
  try {
    parsed = document ? readDocument(document) : parse(file.source)
    if (!isVisual(file.path)) return { parsed, error: '' }
    const shop = isShop(file.path)
    const template = shop ? templateFor(parsed.root, files, stockTemplates) : undefined
    const inv = inventory(
      parsed,
      shop,
      template,
      savedItems(files),
      fileId(file.path),
      companion(files, 'config.yml'),
    )
    return { parsed, inv, error: '' }
  } catch (error) {
    const errorAt = !parsed && error instanceof YamlInputError ? error.offset : undefined
    return { parsed, error: messageOf(error), errorAt }
  }
}

const metaCache = new WeakMap<ConfigFile, { name: string; icon: string; dictionary: Section }>()

function meta(file: ConfigFile, dictionary: Section, parsed?: Parsed) {
  const cached = metaCache.get(file)
  if (cached?.dictionary === dictionary) return cached
  let name = fileId(file.path)
  let icon = file.icon
  if (isVisual(file.path)) {
    try {
      const { root } = parsed ?? parse(file.source)
      name = fileName(file, root, dictionary)
      const item = Object.values(child(root, 'items'))[0]
      const product = Object.values(child(item, 'products'))[0]
      icon ||= str(child(item, 'display-item').material) || str((product as Section)?.material)
    } catch {
      /* A raw draft can be temporarily invalid; use the file name. */
    }
  }
  const value = {
    name,
    dictionary,
    icon: icon || (isMenu(file.path) ? 'BOOK' : scopeOf(file.path).icon),
  }
  metaCache.set(file, value)
  return value
}

function load(): Snapshot {
  const saved = localStorage.getItem(storageKey)
  if (saved) {
    const parsed: Snapshot = JSON.parse(saved)
    if (parsed.files?.length && parsed.files.some(f => f.path === parsed.path)) {
      if (parsed.files.every(f => f.example)) {
        parsed.files = examples()
      }
      return parsed
    }
    throw new Error(t('草稿结构不正确'))
  }
  return { files: examples(), path: 'shops/general.yml', page: 0, index: 10, loose: '' }
}

export function createWorkspace() {
  const saveError = ref('')
  let initial: Snapshot
  try {
    initial = load()
  } catch {
    initial = { files: examples(), path: 'shops/general.yml', page: 0, index: 10, loose: '' }
    saveError.value = t('无法读取草稿，请导出备份')
  }
  const files = shallowRef(initial.files)
  // Only the pristine demo follows the interface language. Once a file is
  // imported or edited the whole project (including its references) is stable.
  watch(languageId, () => {
    if (files.value.every(f => f.example)) {
      const localized = new Map(examples().map(f => [f.path, f]))
      files.value = files.value.map(f => localized.get(f.path) ?? f)
    }
  })
  const saved = computed(() => savedItems(files.value))
  const path = ref(initial.path)
  const page = ref(initial.page)
  const index = ref(initial.index)
  const loose = ref(initial.loose)
  const modal = ref<Dialog>('')
  const mode = ref<Mode>('visual')
  const cursor = shallowRef<NodePath>([])
  const itemFormat = ref(false)
  const expanded = ref(false)
  const topic = ref<EntryGroup>()
  const pendingRules = shallowRef<NodePath>()
  const componentVersion = ref('1.21.11')
  const advancedTooltips = ref(false)
  const configScope = shallowRef<Scope>()

  function newConfig(scope?: Scope) {
    configScope.value = scope
    modal.value = 'config'
  }

  const graph = computed(() => hierarchy(files.value))
  const ancestors = computed(() => graph.value.routes.get(path.value)?.slice(0, -1) ?? [])
  const connection = shallowRef<{ parent: string; existing?: Link; slot?: number; child?: string }>(
    { parent: '' },
  )
  const presentation = ref<Presentation>('inventory')
  const backpack = ref(false)
  const numbers = ref(false)
  const moving = ref(false)
  const toast = ref('')
  const toastError = ref(false)
  let timer: number
  type Alternative = { label: string; run: () => void }
  const confirm = shallowRef({
    title: '',
    description: '',
    label: '',
    run: () => {},
    alternative: undefined as Alternative | undefined,
  })
  const picker = reactive({
    purpose: 'product' as 'product' | 'button' | 'replace',
    slot: -1,
    query: '',
  })
  const undoList = shallowRef<Snapshot[]>([])
  const redoList = shallowRef<Snapshot[]>([])
  const canUndo = computed(() => !!undoList.value.length)
  const canRedo = computed(() => !!redoList.value.length)
  const current = computed(() => files.value.find(f => f.path === path.value)!)
  // Keep only the last validated edit. History holds text, not full YAML trees.
  let lastEdit:
    { file: ConfigFile; result: Analysis; files: ConfigFile[]; language: string } | undefined
  const analysis = computed(() =>
    languageId.value === lastEdit?.language &&
    lastEdit.file === current.value &&
    lastEdit.files === files.value
      ? lastEdit.result
      : analyze(current.value, files.value),
  )
  const inv = computed(() => analysis.value.inv)
  const error = computed(() => analysis.value.error)
  const errorAt = computed(() => analysis.value.errorAt)
  const title = computed(() => meta(current.value, dictionary.value, analysis.value.parsed).name)
  // A renderer may hide occupied slots. Keep all layout edits on the original
  // inventory so adding or moving an entry cannot overwrite a hidden button.
  const slots = computed(() => inv.value?.slots(page.value) ?? [])
  const visibleSlots = computed(() =>
    presentation.value === 'inventory'
      ? slots.value
      : (inv.value?.slots(page.value, true, presentation.value) ?? []),
  )
  const slot = computed(() => slots.value[index.value])
  const selected = computed(() =>
    loose.value
      ? (inv.value?.products.get(loose.value) ?? inv.value?.buttons.get(loose.value))
      : slot.value?.dynamic
        ? (visibleSlots.value[index.value]?.entry ?? slot.value.entry)
        : slot.value?.entry,
  )
  const sourceMode = computed(() => mode.value === 'source' || !analysis.value.parsed)
  const formMode = computed(() => !sourceMode.value && (mode.value === 'form' || !inv.value))
  const boardMode = computed(() => !sourceMode.value && !formMode.value)
  // Browsing a shared or inherited price must not create a local override.
  // Project a private copy into the form, and commit it on the first edit only.
  const inheritedPrice = computed(() => {
    const entry = selected.value
    if (
      topic.value !== 'prices' ||
      entry?.kind !== 'product' ||
      !entry.path.every((key, i) => cursor.value[i] === key)
    ) {
      return
    }
    const key = cursor.value[entry.path.length]
    if (key !== 'buy-prices' && key !== 'sell-prices') return
    const group = price(entry, key === 'buy-prices' ? 'buy' : 'sell', inv.value!.general)
    if (group.inherited || group.actual !== key) return group
  })
  const formDocument = computed(() => {
    const parsed = analysis.value.parsed
    if (!parsed || !inheritedPrice.value) return parsed
    const doc = parsed.doc.clone()
    localPrices(doc, selected.value!, inheritedPrice.value)
    return readDocument(doc)
  })
  const root = computed(() => formDocument.value?.root ?? {})
  const config = computed(() => companion(files.value, 'config.yml') ?? stockRoot('config.yml'))
  const language = computed(() => companion(files.value, 'languages/' + languageId.value + '.yml'))
  const dictionary = computed(() =>
    gameLanguage(
      languageId.value,
      language.value,
      str(child(config.value, 'config-files').language),
    ),
  )
  const form = computed(() => {
    let here = cursor.value
    while (here.length && here !== pendingRules.value) {
      const data = valueAt(root.value, here)
      if (isSection(data) || Array.isArray(data)) {
        break
      }
      here = here.slice(0, -1)
    }
    return markRaw(sectionFor(path.value, root.value, here, config.value, componentVersion.value))
  })
  watch(
    () => JSON.stringify([path.value, selected.value?.path]),
    () => {
      if (boardMode.value && !selected.value?.path.every((key, i) => cursor.value[i] === key)) {
        clearFocus()
      }
    },
  )
  const fieldKeys = computed(() =>
    formDocument.value ? members(formDocument.value.doc, form.value.path) : [],
  )
  const fileList = computed(() =>
    files.value.map(f => ({
      path: f.path,
      ...meta(f, dictionary.value, current.value === f ? analysis.value.parsed : undefined),
    })),
  )

  function notify(text: string, warning = false) {
    clearTimeout(timer)
    toast.value = text
    toastError.value = warning
    timer = window.setTimeout(
      () => {
        toast.value = ''
      },
      warning ? 4800 : 2400,
    )
  }

  function ask(
    title: string,
    description: string,
    label: string,
    run: () => void,
    alternative?: Alternative,
  ) {
    confirm.value = { title, description, label, run, alternative }
    modal.value = 'confirm'
  }

  function snapshot(): Snapshot {
    return {
      files: files.value,
      path: path.value,
      page: page.value,
      index: index.value,
      loose: loose.value,
    }
  }

  const canSave = !saveError.value
  let saveTimer: number | undefined
  const saving = ref(false)

  function save() {
    clearTimeout(saveTimer)
    if (!canSave || !saving.value) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(snapshot()))
      saveError.value = ''
    } catch {
      saveError.value = t('草稿未保存，请导出备份')
    } finally {
      saving.value = false
    }
  }

  watch(
    [files, path, index, page, loose],
    () => {
      if (!canSave) return
      saving.value = true
      clearTimeout(saveTimer)
      saveTimer = window.setTimeout(save, 250)
    },
    { flush: 'sync' },
  )
  window.addEventListener('pagehide', save)

  let lastGroup = ''
  let lastTime = 0

  function commit(next: ConfigFile[], active = path.value, group = '') {
    const now = Date.now()
    if (!group || group !== lastGroup || now - lastTime > 1400) {
      undoList.value = [...undoList.value.slice(-49), snapshot()]
    }
    redoList.value = []
    lastGroup = group
    lastTime = now
    files.value = next
    path.value = active
  }

  function travel(redo = false) {
    moving.value = false
    const from = redo ? redoList : undoList
    const to = redo ? undoList : redoList
    const prev = from.value.at(-1)
    if (!prev) return
    lastGroup = ''
    to.value = [...to.value, snapshot()]
    from.value = from.value.slice(0, -1)
    pendingRules.value = undefined
    if (path.value !== prev.path) {
      clearFocus()
    }
    files.value = prev.files
    path.value = prev.path
    page.value = prev.page
    index.value = prev.index
    loose.value = prev.loose
    toast.value = ''
  }

  function updateSource(source: string) {
    if (source === current.value.source) return
    mode.value = 'source'
    commit(
      files.value.map(f => (f === current.value ? { ...f, source, example: false } : f)),
      path.value,
      'yaml:' + path.value,
    )
  }

  function clearFocus() {
    expanded.value = false
    topic.value = undefined
    cursor.value = []
    itemFormat.value = false
    pendingRules.value = undefined
  }

  function collapse() {
    expanded.value = false
    if (pendingRules.value) {
      cursor.value = selected.value?.path ?? []
      pendingRules.value = undefined
    }
  }

  function select(i: number) {
    moving.value = false
    loose.value = ''
    index.value = i
  }

  function focusFirst() {
    const cells = visibleSlots.value
    const first =
      cells.find(s => s.entry?.kind === 'product') ??
      ((presentation.value === 'inventory' && cells.find(s => s.auto !== undefined)) ||
        cells.find(s => s.entry))
    select(first?.index ?? 0)
  }

  watch(presentation, view => {
    if (view !== 'inventory' && !loose.value && !visibleSlots.value[index.value]?.entry) {
      focusFirst()
    }
  })

  function goPage(p: number) {
    page.value = p
    focusFirst()
  }

  function focusId(id: string) {
    if (!inv.value) return
    const spot = findEntry(inv.value, id)
    if (spot) {
      page.value = spot.page
      select(spot.index)
    } else {
      index.value = -1
      loose.value = id
    }
  }

  function choose(nextPath: string, next?: Mode) {
    lastGroup = ''
    path.value = nextPath
    modal.value = ''
    clearFocus()
    mode.value =
      next ?? (mode.value === 'source' ? 'source' : isVisual(nextPath) ? 'visual' : 'form')
    goPage(0)
  }

  function openGroup(group: EntryGroup | undefined, relative: NodePath = []) {
    const entry = selected.value
    if (!entry || entry.inherited) return
    topic.value = group
    if (boardMode.value) {
      expanded.value = true
    }
    openForm([...entry.path, ...relative])
  }

  function openForm(parts: NodePath = [], view?: 'item' | 'newRules') {
    if (!analysis.value.parsed) return notify(t('请先修正 YAML 语法错误。'), true)
    lastGroup = ''
    moving.value = false
    pendingRules.value = view === 'newRules' ? parts : undefined
    itemFormat.value =
      view === 'item' ||
      (parts.every((key, i) => cursor.value[i] === key) && isItemField(cursor.value[parts.length]))
    cursor.value = parts
    // File search and the full field list can also select a different entry.
    if (
      inv.value &&
      parts.length >= 2 &&
      !selected.value?.path.every((key, i) => parts[i] === key)
    ) {
      const id = String(parts[1])
      const target =
        parts[0] === 'items'
          ? inv.value.products.get(id)
          : parts[0] === 'buttons'
            ? inv.value.buttons.get(id)
            : undefined
      if (target && !target.inherited && target.path.every((key, i) => parts[i] === key)) {
        topic.value = undefined
        focusId(id)
      }
    }
    const owner = selected.value
    if (!owner || owner.inherited || !owner.path.every((key, i) => parts[i] === key)) {
      topic.value = undefined
      expanded.value = false
    } else if (topic.value && parts.length > owner.path.length) {
      topic.value = groupFor(
        String(parts[owner.path.length]),
        config.value,
        owner.kind === 'product',
      )
    }
    if (!expanded.value || !boardMode.value) {
      mode.value = 'form'
    }
    modal.value = ''
  }
  // Browsing rule types must not change the file or add a separate undo step.
  function openRules(parts: NodePath) {
    const data = valueAt(root.value, parts)
    if (data != null && !isSection(data) && !Array.isArray(data)) {
      return notify(t('已有数据类型与目标类型不符，请先转换字段类型。'), true)
    }
    openForm(parts, data == null ? 'newRules' : undefined)
  }

  function openEntry(parts: NodePath = []) {
    const entry = selected.value
    if (!entry) return openForm()
    const target = [...entry.path, ...parts]
    if (entry.inherited) {
      const template = 'menus/shop_menu_templates/' + inv.value!.templateId + '.yml'
      if (!files.value.some(f => f.path === template)) {
        if (!Object.hasOwn(catalog.stock, template)) {
          modal.value = 'import'
          return
        }
        include([{ path: template, source: catalog.stock[template] }])
      } else {
        choose(template)
      }
      openForm(target.slice(2))
    } else {
      openForm(target)
    }
  }

  function showHierarchy(parent = path.value, existing?: Link, slot?: number, child?: string) {
    connection.value = { parent, existing, slot, child }
    modal.value = 'hierarchy'
  }

  function applyProject(next: ConfigFile[], active: string, view?: Mode) {
    commit(next, active)
    choose(active, view ?? (isVisual(active) ? 'visual' : 'form'))
  }

  function switchMode(next: Mode) {
    moving.value = false
    if (next === 'visual' && boardMode.value && expanded.value) return collapse()
    if (next === 'form') {
      if (!analysis.value.parsed) return notify(t('请先修正 YAML 语法错误。'), true)
      if (!cursor.value.length && selected.value && !selected.value.inherited && boardMode.value) {
        cursor.value = selected.value.path
      }
      mode.value = 'form'
      return
    }
    if (next === 'visual') {
      if (!inv.value) {
        if (error.value) return notify(t('请先修正 YAML 中标出的问题。'), true)
        const first = files.value.find(f => isVisual(f.path))
        if (!first) return notify(t('当前项目没有可预览的布局，请先新建商店或菜单。'), true)
        choose(first.path)
      }
      if (page.value >= (inv.value?.pages ?? 1)) {
        goPage(0)
      }
      if (!selected.value) {
        focusFirst()
      }
      if (!expanded.value) {
        pendingRules.value = undefined
      }
    }
    mode.value = next
  }

  function include(incoming: ConfigFile[], replace = false) {
    const paths = new Set(incoming.map(f => f.path.toLowerCase()))
    const next = replace
      ? incoming
      : [...files.value.filter(f => !paths.has(f.path.toLowerCase())), ...incoming]
    applyProject(next, incoming[0].path)
  }

  function removeFile() {
    const next = files.value.filter(f => f.path !== path.value)
    if (!next.length) return notify(t('项目中至少需保留一个文件。'), true)
    applyProject(next, next[0].path)
  }

  function confirmRemove() {
    const refs = referrers(files.value, path.value)
    const warning = refs.length
      ? t(
          '仍有 {0} 个文件引用此文件（{1}）。移除后，引用将保留。',
          refs.length,
          refs
            .slice(0, 3)
            .map(f => fileId(f.path))
            .join(t('、')),
        )
      : ''
    ask(
      t('移除文件？'),
      t('{0}将从工作区移除 {1}。可通过撤销恢复。', warning, path.value),
      t('移除'),
      removeFile,
    )
  }

  function renameFile(target: string) {
    try {
      const next = followRename(files.value, path.value, target)
      applyProject(next, target, mode.value)
      return true
    } catch (e) {
      notify(messageOf(e), true)
      return false
    }
  }

  // Forms can build an incomplete layout in several steps. Only syntax is
  // mandatory here; inventory constraints are enforced again before export.
  function mutate(change: (doc: Document) => void, group = '') {
    if (!formDocument.value) return false
    try {
      const doc = formDocument.value.doc.clone()
      if (pendingRules.value) {
        ensureSection(doc, root.value, pendingRules.value)
      }
      change(doc)
      const file = { ...current.value, example: false, source: serialize(doc) }
      if (file.source === current.value.source) return true
      const next = files.value.map(f => (f === current.value ? file : f))
      const result = analyze(file, next, doc)
      if (!result.parsed) {
        throw new Error(result.error)
      }
      lastEdit = { file, files: next, result, language: languageId.value }
      pendingRules.value = undefined
      commit(next, file.path, group ? path.value + ':' + group : '')
      page.value = Math.min(page.value, (result.inv?.pages ?? 1) - 1)
      return true
    } catch (e) {
      notify(messageOf(e), true)
      return false
    }
  }

  function openTarget(target: FormatTarget) {
    if (!target.exists && !Object.keys(target.value).length) return openRules(target.path)
    if (
      !target.exists &&
      !mutate(doc => ensureSection(doc, root.value, target.path, target.value))
    ) {
      return
    }
    openForm(target.path)
  }

  function setField(key: NodePath, value: unknown) {
    return mutate(doc => replaceValue(doc, key, value), 'field:' + JSON.stringify(key))
  }

  // Each gesture is one reversible transaction, including a rename + layout edit.
  function edit(change: (doc: Document, inv: Inventory) => void, group = '', rename?: string) {
    if (!analysis.value.parsed || !inv.value) return false
    try {
      const doc = analysis.value.parsed.doc.clone()
      change(doc, inv.value)
      const changed = { ...current.value, example: false, source: serialize(doc) }
      if ((!rename || rename === path.value) && changed.source === current.value.source) return true
      const next = followRename(
        files.value.map(f => (f === current.value ? changed : f)),
        path.value,
        rename ?? path.value,
      )
      const file = next.find(f => f.path === (rename ?? path.value))!
      const result = analyze(file, next, changed.source === file.source ? doc : undefined)
      if (result.error) {
        throw new Error(result.error)
      }
      lastEdit = { file, files: next, result, language: languageId.value }
      commit(next, file.path, group ? path.value + ':' + selected.value?.id + ':' + group : '')
      page.value = Math.min(page.value, (result.inv?.pages ?? 1) - 1)
      if (index.value >= slots.value.length) {
        focusFirst()
      }
      return true
    } catch (e) {
      notify(messageOf(e), true)
      return false
    }
  }

  function nextSlot(button: boolean) {
    if (!inv.value) return
    if (button) {
      return slots.value.find(s => !s.entry && !s.placeholder && !s.dynamic && s.auto === undefined)
    }
    return availableSlot(inv.value, page.value, index.value)
  }

  function openPicker(purpose: typeof picker.purpose = 'product', target?: Slot, query = '') {
    const buttonOnly =
      !inv.value?.shop || (inv.value.markers.length > 0 && target && target.auto === undefined)
    picker.purpose = purpose === 'product' && buttonOnly ? 'button' : purpose
    picker.slot = target?.index ?? -1
    picker.query = query
    modal.value = 'picker'
  }

  function add(data: Section, button: boolean, target?: Slot) {
    let id = ''
    const applied = edit((doc, board) => {
      id = addEntry(doc, board, target ?? nextSlot(button), data, button)
    })
    if (applied) {
      focusId(id)
      modal.value = ''
      notify(
        (button ? t('已添加按钮：') : t('已添加商品：')) +
          (selected.value ? entryName(selected.value) : id),
      )
    }
  }

  function place(id: string, target?: Slot, button = !inv.value?.shop) {
    if (target?.entry) {
      select(target.index)
      const entry = target.entry
      if (entry.inherited || target.dynamic || !['product', 'button'].includes(entry.kind)) {
        return notify(t('请在模板或 YAML 中修改该槽位。'), true)
      }
      const displayOnly =
        !entry.product.material ||
        !!entry.product['hook-item'] ||
        (!!entry.display.material && entry.display.material !== entry.product.material)
      const label = displayOnly ? t('仅更换展示材质') : t('更换材质')
      const name = (saved.value.get(id) ?? material(id)).name
      ask(
        label,
        t('将「{0}」替换为「{1}」，保留其他设置。', entryName(entry), name),
        t('更换'),
        () => replace(id, displayOnly),
      )
    } else {
      add(button ? newButton(id) : newProduct(id), button, target)
    }
  }

  function replace(id: string, displayOnly: boolean) {
    const entry = selected.value
    if (entry && edit(doc => replaceMaterial(doc, entry, id, displayOnly))) {
      modal.value = ''
      notify(t('已更换为 {0}', (saved.value.get(id) ?? material(id)).name))
    }
  }

  function duplicate() {
    const entry = selected.value
    if (entry && !entry.inherited && ['product', 'button'].includes(entry.kind)) {
      add(entry.config, entry.kind === 'button')
    }
  }

  function remove() {
    const entry = selected.value
    if (!entry) return
    if (entry.inherited || !['product', 'button'].includes(entry.kind) || slot.value?.dynamic) {
      return notify(t('请在对应菜单的 YAML 中修改该槽位。'), true)
    }
    const repeated =
      inv.value!.layout.filter(token => token.split('||').some(id => id.trim() === entry.id))
        .length > 1
    ask(
      repeated ? t('清空此槽位？') : entry.kind === 'product' ? t('移除商品？') : t('移除按钮？'),
      repeated
        ? t('其他槽位仍可引用「{0}」。', entryName(entry))
        : t('将移除「{0}」及其配置。可通过撤销恢复。', entryName(entry)),
      t('确认移除'),
      () => {
        if (edit((doc, board) => removeEntry(doc, board, entry, slot.value))) {
          loose.value = ''
          if (index.value < 0) {
            focusFirst()
          }
          notify(t('已移除 {0}', entryName(entry)))
        }
      },
    )
  }

  function move(index: number, destination: Slot) {
    if (loose.value && index === -1) {
      if (edit((doc, board) => placeExisting(doc, board, loose.value, destination))) {
        select(destination.index)
      }
      return
    }
    const from = slots.value[index]
    moving.value = false
    if (!from || index === destination.index) return
    const id = from.entry?.id
    if (edit((doc, board) => moveSlot(doc, board, from, destination))) {
      if (id && destination.auto !== undefined) {
        focusId(id)
      } else {
        select(destination.index)
      }
    }
  }

  return reactive({
    expanded,
    topic,
    inheritedPrice,
    openGroup,
    collapse,
    files,
    current,
    fileList,
    saved,
    title,
    path,
    inv,
    error,
    errorAt,
    page,
    slots,
    visibleSlots,
    slot,
    selected,
    index,
    loose,
    modal,
    picker,
    confirm,
    mode,
    sourceMode,
    boardMode,
    formMode,
    form,
    itemFormat,
    fieldKeys,
    root,
    config,
    dictionary,
    numbers,
    componentVersion,
    advancedTooltips,
    presentation,
    backpack,
    graph,
    ancestors,
    connection,
    configScope,
    newConfig,
    openForm,
    openRules,
    openEntry,
    showHierarchy,
    applyProject,
    renameFile,
    mutate,
    setField,
    confirmRemove,
    openTarget,
    moving,
    toast,
    toastError,
    canUndo,
    canRedo,
    saving,
    saveError,
    notify,
    ask,
    travel,
    updateSource,
    select,
    focusId,
    focusFirst,
    goPage,
    choose,
    switchMode,
    include,
    removeFile,
    edit,
    openPicker,
    place,
    replace,
    duplicate,
    remove,
    move,
  })
}

export const workspaceKey: InjectionKey<ReturnType<typeof createWorkspace>> = Symbol('workspace')

export function useWorkspace() {
  return inject(workspaceKey)!
}
