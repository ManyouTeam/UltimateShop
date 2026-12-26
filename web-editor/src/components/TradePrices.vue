<script setup lang="ts">
import { computed, nextTick, useId } from 'vue'
import type { Document } from 'yaml'
import { useWorkspace } from '../workspace.ts'
import { t } from '../lib/i18n.ts'
import { catalog, economies, economyHooks, stockRoot } from '../lib/catalog.ts'
import { companion, fileId } from '../lib/files.ts'
import { child, numberOrExpression, put, str, type NodePath } from '../lib/yaml.ts'
import { material } from '../lib/materials.ts'
import { nextKey, reorder } from '../lib/structure.ts'
import { conditionKey } from '../lib/schema.ts'
import { suggestedMode } from '../lib/modes.ts'
import { setApply } from '../lib/apply.ts'
import {
  directions,
  price,
  money,
  checkPrice,
  disablePrices,
  localPrices,
  changeSource,
  syncPriceText,
  type PriceRule,
} from '../lib/prices.ts'
import ModeInput from './ModeInput.vue'
import ApplyFields from './ApplyFields.vue'
import ItemArt from './ItemArt.vue'
import OptionIcon from './OptionIcon.vue'
import RequirementTags from './RequirementTags.vue'
import { tradeRequirements } from '../lib/requirements.ts'
import Icon from './Icon.vue'

const editor = useWorkspace()
const entry = computed(() => editor.selected!)
const general = computed(() => editor.inv!.general)
const mode = computed(() => str(entry.value.config['price-mode']))
const inherited = computed(() => str(general.value['price-mode'], 'ANY'))
const modifier = computed(
  () => (entry.value.config['price-modifier'] ?? general.value['price-modifier']) === true,
)
const templates = computed(() => [
  ...new Set(
    [...editor.files.map(file => file.path), ...Object.keys(catalog.stock)]
      .filter(path => path.startsWith('shared_prices/'))
      .map(fileId),
  ),
])
const listId = useId()
const groups = computed(() =>
  directions.map(dir => ({
    ...price(entry.value, dir, general.value),
    dir,
    label: dir === 'buy' ? t('购买') : t('出售'),
    title: dir === 'buy' ? t('购买价格') : t('出售价格'),
    conditions: conditionKey(editor.config, dir + '-prices'),
  })),
)
type Group = (typeof groups.value)[number]
const suggestion = computed(() => {
  for (const group of groups.value) {
    const suggested = suggestedMode(group.options, mode.value || inherited.value)
    if (suggested) return suggested
  }
  return ''
})

function setMode(value: string) {
  editor.setField([...entry.value.path, 'price-mode'], value || undefined)
}

function templateAmount(row: PriceRule) {
  if (!row.shared) return '1'
  const path = 'shared_prices/' + row.shared + '.yml'
  const source =
    companion(editor.files, path) ?? (Object.hasOwn(catalog.stock, path) ? stockRoot(path) : {})
  return str(source.amount) || t('留空继承模板')
}

function external(row: PriceRule) {
  return (
    row.rule['economy-plugin'] != null && !economies.includes(row.plugin) && row.type === row.plugin
  )
}

function hasId(row: PriceRule) {
  return (
    external(row) || (row.plugin && (economyHooks[row.plugin] || row.rule['economy-type'] != null))
  )
}

function mutate(group: Group, action: (doc: Document, path: NodePath) => void) {
  return editor.mutate(doc => action(doc, localPrices(doc, entry.value, group)))
}

function update(group: Group, row: PriceRule, key: string, event: Event) {
  const value = (event.target as HTMLInputElement).value.trim()
  if (value === str(row.rule[key])) return
  if (key === 'amount' && Number(value) < 0) {
    const input = event.target as HTMLInputElement
    input.value = row.amount
    return editor.notify(t('价格不能小于 0。'), true)
  }
  const next =
    key === 'amount' ? (value ? numberOrExpression(value, row.rule.amount) : undefined) : value
  mutate(group, (doc, path) => {
    const at = [...path, row.key]
    put(doc, [...at, key], next)
    if (key === 'economy-type' || key === 'economy-plugin') {
      syncPriceText(doc, at, row.rule, { ...row.rule, [key]: next })
    }
  })
}

function remove(group: Group, row: PriceRule) {
  const paired = [...entry.value.path, group.conditions, row.key]
  const removeCondition = Object.hasOwn(child(entry.value.config, group.conditions), row.key)
  editor.ask(
    t('移除「{0}」？', group.title + ' · ' + row.key),
    removeCondition ? t('同时移除此价格对应的条件组。') : t('仅移除此条价格，其他价格保持不变。'),
    t('移除'),
    () => {
      editor.mutate(doc => {
        if (group.multiple) {
          put(doc, [...localPrices(doc, entry.value, group), row.key], undefined)
        } else {
          disablePrices(doc, entry.value, group.dir, general.value)
        }
        if (removeCondition) {
          put(doc, paired, undefined)
        }
      })
    },
  )
}

async function add(group: Group) {
  const key = String(nextKey({ ...group.options, ...child(entry.value.config, group.conditions) }))
  if (!mutate(group, (doc, path) => put(doc, [...path, key], money(1)))) return
  await nextTick()
  const target = document.getElementById(listId + group.dir + key)
  target?.scrollIntoView({ block: 'nearest' })
  target?.querySelector('select')?.focus({ preventScroll: true })
}

function toggle(group: Group, event: Event) {
  const input = event.target as HTMLInputElement
  input.checked = group.enabled
  if (!group.enabled) return add(group)
  editor.ask(
    t('关闭{0}？', group.label),
    t('此操作将移除此商品的{0}价格规则。', group.label),
    t('关闭{0}', group.label),
    () => {
      editor.mutate(doc => disablePrices(doc, entry.value, group.dir, general.value))
    },
  )
}

function open(group: Group, row: PriceRule, view?: 'item' | 'condition') {
  if (view === 'condition') {
    return editor.openRules([...entry.value.path, group.conditions, row.key])
  }
  editor.openForm([...entry.value.path, group.group, row.key], view)
}

function change(group: Group, row: PriceRule, event: Event) {
  const source = (event.target as HTMLSelectElement).value
  const ref = source === 'shared-price' ? templates.value[0] : ''
  if (
    !mutate(group, (doc, path) => {
      changeSource(doc, [...path, row.key], row.rule, source === 'external' ? '' : source, ref)
    })
  ) {
    return
  }
  if (['material', 'hook', 'match-item'].includes(source)) {
    open(group, row, 'item')
  }
}
</script>

<template>
  <div class="price-list">
    <ModeInput :value="mode" :inherited="inherited" :label="t('价格模式')" @change="setMode" />
    <button
      v-if="entry.config.prices != null"
      class="link"
      :title="t('购买和出售共用的价格。单独设置的购买价格或出售价格优先。')"
      @click="editor.openForm([...entry.path, 'prices'])"
    >
      <Icon name="pencil" :size="15" />
      {{ t('通用价格') }}
    </button>
    <div class="suggest-mode" v-if="suggestion">
      {{
        t('当前价格包含公式或交易次数限制。{0} 按固定单价结算，无法逐份计价。', mode || inherited)
      }}
      <button class="link" @click="setMode(suggestion)">{{ t('改用 {0}', suggestion) }}</button>
    </div>
    <section v-for="group in groups" :key="group.dir" class="price-group" :data-dir="group.dir">
      <div class="price-head">
        <h3>
          <OptionIcon :name="group.group" :size="21" />
          {{ group.title }}
          <span>{{ group.list.length }}</span>
        </h3>
        <button
          v-if="group.enabled"
          class="link"
          :aria-label="t('添加{0}', group.title)"
          @click="add(group)"
        >
          <Icon name="plus" :size="15" />
          {{ t('添加价格') }}
        </button>
        <label
          v-if="group.dir === 'sell'"
          class="price-switch"
          :title="t('开启后按实际交付物品的耐久、描述或 NBT 等修正售价，规则来自全局出售设置。')"
        >
          {{ t('价格修正') }}
          <input
            type="checkbox"
            class="switch"
            :checked="modifier"
            @change="editor.setField([...entry.path, 'price-modifier'], !modifier)"
          />
        </label>
        <label class="price-switch">
          {{ t('允许{0}', group.label) }}
          <input
            type="checkbox"
            class="switch"
            :checked="group.enabled"
            @change="toggle(group, $event)"
          />
        </label>
      </div>
      <template v-if="group.enabled">
        <small v-if="group.inherited || group.actual !== group.group" class="inherit-note">
          {{
            t(
              '当前沿用 {0}。单独编辑会为此商品创建独立的{1}。',
              (group.inherited ? 'general-configs.' : '') + group.actual,
              group.title,
            )
          }}
        </small>
        <article
          v-for="(row, index) in group.list"
          :id="listId + group.dir + row.key"
          :key="row.key"
          class="price-rule"
          :data-id="row.key"
          :aria-label="group.title + ' · ' + row.key"
        >
          <div class="price-toolbar">
            <div class="price-identity">
              <span class="price-id">
                ID
                <code>{{ row.key }}</code>
              </span>
              <RequirementTags :needs="tradeRequirements(row.rule)" />
            </div>
            <div class="price-actions">
              <button class="btn edit-price" @click="open(group, row)">
                <Icon name="pencil" :size="15" />
                {{ t('编辑价格') }}
              </button>
              <button class="btn" @click="open(group, row, 'condition')">
                <OptionIcon name="branch" :size="16" />
                {{ t('适用条件') }}
              </button>
              <button
                class="icon-btn danger-text"
                :aria-label="t('移除 {0}', group.title + ' · ' + row.key)"
                :title="t('移除')"
                @click="remove(group, row)"
              >
                <Icon name="trash" :size="18" />
              </button>
            </div>
          </div>
          <div class="price-data">
            <label class="prop-field">
              {{ t('货币类型') }}
              <select
                class="source"
                :value="external(row) ? 'external' : row.type"
                :aria-label="group.title + ' · ' + row.key + ' · ' + t('货币类型')"
                @change="change(group, row, $event)"
              >
                <optgroup :label="t('插件货币')">
                  <option v-for="id in economies" :key="id" :value="id">
                    {{ id }}{{ Object.hasOwn(economyHooks, id) ? '' : ' · ' + t('需另行接入') }}
                  </option>
                  <option value="external">{{ t('自定义经济插件') }}</option>
                </optgroup>
                <optgroup :label="t('其他类型')">
                  <option value="exp">{{ t('经验点数') }}</option>
                  <option value="levels">{{ t('经验等级') }}</option>
                  <option value="material">{{ t('以物易物') }}</option>
                  <option value="hook">{{ t('第三方物品') }}</option>
                  <option value="match-item">{{ t('物品匹配') }}</option>
                  <option value="match-placeholder">{{ t('占位符与动作') }}</option>
                  <option value="shared-price">{{ t('共享价格') }}</option>
                  <option value="reserve">{{ t('仅执行动作') }}</option>
                  <option value="free">{{ t('免费') }}</option>
                  <option
                    v-if="
                      !row.plugin &&
                      row.rule['economy-type'] &&
                      !['exp', 'levels'].includes(row.type)
                    "
                    :value="row.type"
                  >
                    {{ row.type }}
                  </option>
                </optgroup>
              </select>
            </label>
            <label class="prop-field" v-if="row.type !== 'free'">
              {{ t('数量或金额') }}
              <input
                class="amount"
                :value="row.amount"
                :aria-label="group.title + ' · ' + row.key + ' · ' + t('数量或金额')"
                :placeholder="templateAmount(row)"
                @change="update(group, row, 'amount', $event)"
              />
            </label>
            <label v-if="external(row)" class="prop-field">
              {{ t('经济插件') }}
              <input
                :value="row.plugin"
                placeholder="economy-plugin"
                @change="update(group, row, 'economy-plugin', $event)"
              />
            </label>
            <label v-if="hasId(row)" class="prop-field">
              {{ t('货币 ID') }}
              <input
                class="currency-id"
                :value="row.currencyId"
                placeholder="economy-type"
                @change="update(group, row, 'economy-type', $event)"
              />
            </label>
            <label v-if="row.type === 'shared-price'" class="prop-field">
              {{ t('共享价格 ID') }}
              <input
                :value="row.shared"
                :list="listId"
                @change="update(group, row, 'shared-price', $event)"
              />
            </label>
            <label v-if="row.type === 'match-placeholder'" class="prop-field">
              {{ t('余额占位符') }}
              <input
                :value="str(row.rule['match-placeholder'])"
                @change="update(group, row, 'match-placeholder', $event)"
              />
            </label>
            <button
              class="item-edit"
              v-if="['material', 'hook', 'match-item'].includes(row.type)"
              @click="open(group, row, 'item')"
            >
              <ItemArt
                v-if="row.reference"
                :item="editor.saved.get(row.reference) || material(row.reference)"
              />
              <OptionIcon v-else name="gem" />
              <span>
                {{ row.type === 'match-item' ? t('物品匹配') : t('编辑物品') }}
                <small>{{ row.reference || 'ItemFormat' }}</small>
              </span>
              <Icon name="chevron-right" :size="16" />
            </button>
          </div>
          <small v-if="checkPrice(row)" class="suggest-mode" role="alert">
            {{ checkPrice(row) }}
          </small>
          <small v-if="row.plugin && !Object.hasOwn(economyHooks, row.plugin)" class="suggest-mode">
            {{ t('当前版本未内置 {0} 接口，服务器需另行接入。', row.plugin) }}
          </small>
          <small v-if="row.type === 'match-placeholder'">
            {{ t('余额占位符仅用于检查余额。实际收支需通过扣除动作或发放动作完成。') }}
          </small>
          <div v-if="group.multiple" class="price-options">
            <button
              class="link"
              :disabled="!index"
              @click="mutate(group, (doc, path) => reorder(doc, path, index, index - 1))"
            >
              {{ t('上移') }}
            </button>
            <button
              class="link"
              :disabled="index === group.list.length - 1"
              @click="mutate(group, (doc, path) => reorder(doc, path, index, index + 1))"
            >
              {{ t('下移') }}
            </button>
          </div>
          <details class="apply">
            <summary>
              {{ t('适用次数') }}
              <code v-if="Array.isArray(row.rule.apply) && row.rule.apply.length">
                {{ row.rule.apply.join(', ') }}
              </code>
              <code v-else>
                {{ str(row.rule['start-apply'], '0') }} – {{ str(row.rule['end-apply'], '∞') }}
              </code>
            </summary>
            <ApplyFields
              :data="row.rule"
              price
              :mode="mode || inherited"
              :label="group.title + ' · ' + row.key"
              @change="
                (key, next) =>
                  mutate(group, (doc, path) => setApply(doc, [...path, row.key], key, next))
              "
            />
          </details>
        </article>
      </template>
    </section>
    <datalist :id="listId"><option v-for="id in templates" :key="id" :value="id" /></datalist>
  </div>
</template>

<style scoped>
.price-list,
.price-group {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 15px;
}
.price-group {
  gap: 10px;
  border-top: 1px solid var(--line);
  padding-top: 14px;
}
.price-head,
.price-head h3,
.price-switch,
.link,
.price-toolbar,
.price-identity,
.price-actions,
.price-options,
.item-edit {
  display: flex;
  align-items: center;
  gap: 7px;
}
.price-head {
  gap: 10px 22px;
  flex-wrap: wrap;
}
.price-head h3 {
  font-size: 16px;
  margin: 0 auto 0 0;
}
.price-head h3 span {
  color: var(--muted);
  font: 14px var(--mono);
}
.price-switch,
.link {
  font-size: 13px;
}
.price-switch {
  color: var(--soft);
  gap: 9px;
}
.price-rule {
  padding: 12px 14px;
  background: #292a44;
  border: 1px solid var(--line);
  border-radius: 5px;
  min-width: 0;
}
.price-data {
  display: flex;
  align-items: end;
  gap: 10px;
  flex-wrap: wrap;
}
.price-toolbar {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}
.price-identity {
  flex-wrap: wrap;
  min-width: 0;
  gap: 6px 10px;
}
.price-id {
  color: var(--soft);
  font-size: 13px;
  overflow-wrap: anywhere;
}
.price-id code {
  color: var(--accent-hi);
  font: 600 14px var(--mono);
}
.price-data .prop-field {
  flex: 1 1 112px;
  gap: 6px;
  font-size: 13px;
}
.price-data .prop-field:has(.source) {
  flex: 1.3 1 170px;
}
.price-data select,
.price-data input {
  height: 37px;
  font-size: 14px;
  padding-inline: 10px;
}
.price-data input {
  font: 14px var(--mono);
}
.price-actions {
  flex-wrap: wrap;
  gap: 8px;
}
.price-actions .btn {
  height: 32px;
  padding-inline: 10px;
  font-size: 13px;
  gap: 6px;
}
.price-actions .edit-price {
  background: #503b79;
  border-color: #8964c6;
}
.price-actions .danger-text {
  color: var(--muted);
}
.item-edit {
  background: var(--well);
  border: 1px solid var(--edge);
  padding: 5px 8px;
  border-radius: 4px;
  font-size: 13px;
  text-align: left;
  flex: 1 1 155px;
  min-width: 0;
}
.item-edit:hover {
  border-color: var(--accent);
}
.item-edit > span {
  flex: 1;
  min-width: 0;
}
.item-edit small {
  display: block;
  font: 12px var(--mono);
  margin-top: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.item-edit .item-art {
  width: 30px;
  flex: none;
}
.price-options {
  float: right;
  gap: 14px;
  margin-top: 11px;
  margin-left: 14px;
}
.price-options .link,
.apply {
  font-size: 13px;
}
.apply {
  margin-top: 11px;
  color: var(--soft);
}
.apply summary {
  color: var(--accent-hi);
  cursor: pointer;
  width: fit-content;
  max-width: 100%;
}
.apply summary code {
  font: 13px var(--mono);
  color: var(--muted);
  margin-left: 4px;
}
.apply .apply-fields {
  clear: both;
  padding-top: 12px;
}
.suggest-mode,
.price-rule > small,
.inherit-note {
  display: block;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.5;
}
.price-rule > small {
  margin-top: 8px;
}
.price-list .suggest-mode {
  color: var(--gold);
}
.suggest-mode .link {
  display: inline-block;
  padding-left: 6px;
  white-space: nowrap;
}
.price-list {
  container: prices / inline-size;
}
@container prices (max-width:510px) {
  .price-rule {
    padding: 10px;
  }
  .price-data {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    gap: 10px;
  }
  .price-actions {
    gap: 6px;
  }
  .price-actions .btn {
    padding: 0 7px;
  }
  .price-actions .icon-btn {
    width: 25px;
  }
  .price-data .prop-field:nth-child(n + 3),
  .item-edit {
    grid-column: 1 / -1;
  }
  .price-head {
    gap: 8px 13px;
  }
  .price-switch {
    gap: 4px;
  }
  .price-options {
    gap: 9px;
    flex-wrap: wrap;
  }
}
@container prices (max-width:420px) {
  .price-actions {
    width: 100%;
  }
  .price-actions .btn {
    flex: 1 1 auto;
    min-width: 0;
    height: auto;
    min-height: 32px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
</style>
