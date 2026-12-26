<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { fileId } from '../lib/files.ts'
import { section, str } from '../lib/yaml.ts'
import { changeSource, sourceOf } from '../lib/prices.ts'
import { economyHooks } from '../lib/catalog.ts'
import { valueAt } from '../lib/structure.ts'
import { modeInfo, suggestedMode } from '../lib/modes.ts'
import ModeInput from './ModeInput.vue'
import Icon from './Icon.vue'
import OptionIcon from './OptionIcon.vue'
import RequirementTags from './RequirementTags.vue'
import { fieldRequirements } from '../lib/requirements.ts'

const editor = useWorkspace()
const ctx = computed(() => editor.form)
const switching = ref(false)
watch(
  () => JSON.stringify(ctx.value.path),
  () => {
    switching.value = false
  },
)
const data = computed(() => section(ctx.value.data))
const collection = computed(() => ['things', 'prices'].includes(ctx.value.kind))
const group = computed(() => ctx.value.path.slice(0, collection.value ? undefined : -1))
const owner = computed(() => group.value.slice(0, -1))
const key = computed(() => (group.value.at(-1) === 'products' ? 'product-mode' : 'price-mode'))
const mode = computed(() => str(valueAt(editor.root, [...owner.value, key.value])))
const inherited = computed(() =>
  owner.value[0] === 'items'
    ? str(valueAt(editor.root, ['general-configs', key.value]), 'ANY')
    : 'ANY',
)
const current = computed(() => mode.value || inherited.value)
const suggested = computed(() =>
  group.value.length && key.value === 'price-mode'
    ? suggestedMode(valueAt(editor.root, group.value), current.value)
    : '',
)
const sources = computed<Record<string, [string, string]>>(() => ({
  plugin: [t('插件货币'), 'coin'],
  exp: [t('经验点数'), 'vial'],
  levels: [t('经验等级'), 'meter'],
  material: [t('物品'), 'gem'],
  hook: [t('第三方物品'), 'wand'],
  'match-item': [t('物品匹配'), 'key'],
  'match-placeholder': [t('占位符'), 'formula'],
  'shared-price': [t('共享价格'), 'coins'],
}))
const plugin = computed(() => str(data.value['economy-plugin']))
const active = computed(() => {
  const source = sourceOf(data.value)
  return plugin.value && source === plugin.value ? 'plugin' : source
})
const available = computed(() =>
  Object.keys(sources.value).filter(
    k => k !== 'shared-price' || (group.value.length && ctx.value.kind === 'price'),
  ),
)

function change(type: string) {
  if (type === active.value) return
  const path = ctx.value.path
  const run = () => {
    const changed = editor.mutate(doc => {
      const first = editor.files.find(f => f.path.startsWith('shared_prices/'))
      const id = type === 'shared-price' ? (first ? fileId(first.path) : 'vault') : ''
      changeSource(
        doc,
        path,
        data.value,
        type === 'plugin' ? 'Vault' : type,
        id,
        ctx.value.kind === 'price',
      )
    })
    if (changed) {
      switching.value = false
      editor.itemFormat = type === 'material' || type === 'hook'
    }
  }
  if (active.value !== 'free') {
    editor.ask(
      t('改用{0}？', sources.value[type][0]),
      t('将替换货币和物品来源，保留数量、显示文本、条件和动作。'),
      t('切换来源'),
      run,
    )
  } else {
    run()
  }
}

function setMode(val: string) {
  editor.setField([...owner.value, key.value], val || undefined)
}
</script>

<template>
  <div v-if="collection" class="format-panel">
    <ModeInput
      :value="mode"
      :inherited="inherited"
      :product="key === 'product-mode'"
      :label="key === 'product-mode' ? t('商品模式') : t('价格模式')"
      @change="setMode"
    />
  </div>
  <template v-else>
    <section class="format-panel">
      <div v-if="ctx.kind === 'price'" class="row-spread">
        <strong>
          {{ plugin || sources[active]?.[0] || (active === 'free' ? t('免费') : t('货币类型')) }}
        </strong>
        <button class="link" :aria-expanded="switching" @click="switching = !switching">
          {{ t('切换来源') }}
          <Icon :name="switching ? 'chevron-down' : 'chevron-right'" :size="16" />
        </button>
      </div>
      <small v-else-if="group.length">{{ modeInfo(current, true).title }} · {{ current }}</small>
      <div v-if="ctx.kind !== 'price' || switching" class="shortcuts">
        <button v-for="k in available" :key="k" :aria-pressed="active === k" @click="change(k)">
          <OptionIcon :name="sources[k][1]" :size="20" />
          {{ sources[k][0] }}
          <RequirementTags :needs="fieldRequirements(ctx, k)" />
        </button>
      </div>
      <small v-if="active === 'shared-price'">
        {{ t('当前价格的设置优先于共享价格中的同名设置。') }}
      </small>
      <small v-else-if="active === 'match-placeholder'">
        {{ t('余额占位符仅用于检查余额。实际收支需通过扣除动作或发放动作完成。') }}
      </small>
      <small
        class="caution"
        v-else-if="active === 'plugin' && !Object.hasOwn(economyHooks, plugin)"
      >
        {{ t('当前版本未内置 {0} 接口，服务器需另行接入。', plugin) }}
      </small>
      <small v-else-if="active === 'plugin'">
        {{ t('若插件支持多种货币，请指定货币 ID。') }}
      </small>
      <button
        v-if="active === 'plugin' && economyHooks[plugin] && data['economy-type'] == null"
        class="link"
        @click="editor.setField([...ctx.path, 'economy-type'], '')"
      >
        <Icon name="plus" :size="15" />
        {{ t('货币 ID') }} · economy-type
      </button>
    </section>
  </template>
  <div v-if="suggested" class="mode-warning">
    <span>
      {{ t('当前价格包含公式或交易次数限制。{0} 按固定单价结算，无法逐份计价。', current) }}
    </span>
    <button class="link" @click="setMode(suggested)">{{ t('改用 {0}', suggested) }}</button>
  </div>
</template>

<style scoped>
.format-panel .caution {
  color: var(--gold);
}
.mode-warning {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  align-items: center;
  margin: 10px 0;
  font-size: 13px;
  color: var(--gold);
  line-height: 1.6;
}
.link {
  display: flex;
  align-items: center;
  gap: 3px;
}
</style>
