<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { catalog } from '../lib/catalog.ts'
import { asVariants } from '../lib/formats.ts'
import { entryTooltip } from '../lib/game.ts'
import { itemTooltip, resolveItem } from '../lib/tooltip.ts'
import { syncPriceText } from '../lib/prices.ts'
import { conditionKey } from '../lib/schema.ts'
import { material } from '../lib/materials.ts'
import { valueAt } from '../lib/structure.ts'
import { child, put, section, str, type NodePath } from '../lib/yaml.ts'
import OptionIcon from './OptionIcon.vue'
import RequirementTags from './RequirementTags.vue'
import { componentRequirements } from '../lib/requirements.ts'
import ItemArt from './ItemArt.vue'
import Icon from './Icon.vue'
import RichText from './RichText.vue'
import MaterialPicker from './MaterialPicker.vue'

const editor = useWorkspace()
const ctx = computed(() => editor.form)
const path = computed(() => ctx.value.path)
const component = computed(() => ctx.value.kind === 'component')
const base = computed(() =>
  section(component.value ? valueAt(editor.root, path.value.slice(0, -1)) : ctx.value.data),
)
const visual = computed(() => ({ ...base.value, ...child(base.value, 'component') }))
const art = computed(() => {
  const id = str(base.value['hook-item'] ?? base.value.material ?? base.value.item)
  return editor.saved.get(id) ?? material(id, str(visual.value.skull))
})
const itemPath = computed(() => (component.value ? path.value.slice(0, -1) : path.value))
const tooltip = computed(() => {
  const options = { advanced: editor.advancedTooltips, version: editor.componentVersion }
  // Menu lore applies only to the display item, not to payment or reward items.
  const [root, id, field] = itemPath.value
  if (root === 'items' && field === 'display-item' && editor.inv) {
    const product = editor.inv.products.get(String(id))
    if (product) {
      return entryTooltip(
        { ...product, display: base.value },
        editor.inv,
        editor.files,
        editor.config,
        editor.dictionary,
        options,
      )
    }
  }
  return itemTooltip(resolveItem(base.value, editor.files), {
    ...options,
    fallback: art.value.name,
    dictionary: editor.dictionary,
  })
})
const related = computed(() => {
  if (path.value.at(-1) === 'display-item') return path.value.slice(0, -1)
  if (path.value.at(-2) === 'display-item') return path.value.slice(0, -2)
  return undefined
})
const direct = computed(() => path.value.at(-1) === 'display-item')
const hook = computed(() => !!base.value['hook-plugin'])
const picking = ref(false)
const sections = computed(() => [
  ['component', t('组件'), 'gem'],
  ['enchants', t('附魔'), 'book'],
  ['attributes', t('属性'), 'blade'],
  ['lore', t('描述'), 'scroll'],
])

function open(key: string) {
  const target = [...path.value, key]
  if (valueAt(editor.root, target) == null) {
    const initial = ['lore', 'attributes'].includes(key) ? [] : {}
    if (!editor.setField(target, initial)) return
  }
  editor.openForm(target)
}

function change(id: string) {
  picking.value = false
  const at = itemPath.value
  const run = () =>
    editor.mutate(doc => {
      for (const key of ['hook-plugin', 'hook-item', 'hook-item-type', 'item']) {
        put(doc, [...at, key], undefined)
      }
      put(doc, [...at, 'material'], id)
      if (ctx.value.kind === 'price') {
        syncPriceText(doc, at, base.value, {
          ...base.value,
          material: id,
          'hook-plugin': undefined,
          'hook-item': undefined,
        })
      }
    })
  if (hook.value) {
    editor.ask(
      t('切换到原版或保存的物品？'),
      t('将移除物品提供插件和第三方物品 ID，保留其他属性。'),
      t('切换物品'),
      run,
    )
  } else {
    run()
  }
}

function toHook() {
  const at = itemPath.value
  editor.ask(
    t('使用第三方物品？'),
    t('将材质替换为物品提供插件和第三方物品 ID。已配置的外观属性仍优先于第三方物品的默认外观。'),
    t('切换来源'),
    () => {
      if (
        editor.mutate(doc => {
          put(doc, [...at, 'material'], undefined)
          put(doc, [...at, 'hook-plugin'], 'ItemsAdder')
          put(doc, [...at, 'hook-item'], '')
        })
      ) {
        editor.openForm(at)
      }
    },
  )
}

function variants() {
  if (!related.value) return
  const at = [...related.value, 'display-item']
  if (direct.value && !editor.mutate(doc => asVariants(doc, at))) return
  editor.openForm(at)
}

function rules() {
  const at: NodePath = [
    ...related.value!,
    conditionKey(ctx.value.config, 'display-item'),
    path.value.at(-1)!,
  ]
  editor.openRules(at)
}
</script>

<template>
  <section class="item-format format-panel">
    <div class="item-preview">
      <button
        class="item-frame"
        @click="picking = true"
        :title="t('选择物品材质')"
        :aria-label="t('选择物品材质')"
      >
        <ItemArt :item="art" :amount="str(visual.amount)" />
      </button>
      <div class="item-tip">
        <template v-if="tooltip">
          <RichText :text="tooltip.name" />
          <div v-for="(line, i) in tooltip.lines" :key="i" class="tip-line">
            <RichText :text="line" />
          </div>
        </template>
        <span v-else class="muted">{{ t('隐藏提示框') }}</span>
        <small v-if="hook || !editor.advancedTooltips || !tooltip">
          {{ hook ? base['hook-plugin'] + ' · ' : '' }}{{ art.id }}
        </small>
      </div>
      <button
        v-if="!hook && !component && !['price', 'thing'].includes(ctx.kind)"
        class="link"
        @click="toHook"
      >
        {{ t('第三方物品') }}
      </button>
    </div>
    <label v-if="tooltip" class="toggle-label tooltip-toggle">
      <input v-model="editor.advancedTooltips" type="checkbox" class="switch" />
      {{ t('高级提示框') }}
    </label>
    <div v-if="component" class="version-choice">
      <RequirementTags :needs="componentRequirements" />
      <label>
        {{ t('Paper 组件版本') }}
        <select :aria-label="t('Paper 组件版本')" v-model="editor.componentVersion">
          <option v-for="(_, v) in catalog.components" :key="v">{{ v }}</option>
        </select>
      </label>
      <small>
        {{ t('版本仅用于筛选可添加的组件，已配置的值将保留。') }}
      </small>
    </div>
    <div class="shortcuts">
      <template v-for="[key, title, icon] of sections" :key="key">
        <button v-if="!(component && key === 'component')" @click="open(key)">
          <OptionIcon :name="icon" :size="19" />
          {{ title }}
          <RequirementTags v-if="key === 'component'" :needs="componentRequirements" />
          <Icon v-if="!Object.hasOwn(section(ctx.data), key)" name="plus" :size="14" />
        </button>
      </template>
      <button v-if="related" @click="variants">
        <OptionIcon name="image" :size="19" />
        {{ direct ? t('转为多外观') : t('全部外观') }}
      </button>
      <button v-if="related && !direct" @click="rules">
        <OptionIcon name="branch" :size="19" />
        {{ t('展示物品条件') }}
      </button>
    </div>
    <small v-if="hook">
      {{
        t(
          '当前使用 {0}。可通过全局配置中的 hook-item-method 切换物品来源。',
          editor.config['hook-item-method'] === 'ITEMBRIDGE'
            ? 'ItemBridge'
            : t('US 内置物品提供器'),
        )
      }}
    </small>
  </section>
  <MaterialPicker v-if="picking" @close="picking = false" @pick="change" />
</template>

<style scoped>
.item-preview {
  display: flex;
  align-items: center;
  gap: 15px;
}
.item-preview .item-frame {
  width: 68px;
  height: 68px;
  border-color: #73619c;
}
.item-preview .item-frame:hover {
  border-color: var(--gold);
}
.item-tip {
  flex: 1;
  min-width: 0;
  font: 18px/1.35 var(--pixel);
  overflow-wrap: anywhere;
  max-height: min(40vh, 340px);
  overflow: auto;
}
.item-tip small {
  display: block;
  font: 13px var(--mono);
  margin-top: 5px;
}
.tip-line {
  color: #beb1de;
  min-height: 0.5em;
}
.item-preview .link {
  font-size: 13px;
  white-space: nowrap;
}
.version-choice,
.version-choice label {
  display: flex;
  gap: 9px;
  align-items: center;
  flex-wrap: wrap;
}
.version-choice select {
  width: 120px;
  height: 33px;
}
</style>
