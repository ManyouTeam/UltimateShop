<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { directions } from '../lib/prices.ts'
import { companion } from '../lib/files.ts'
import { child, isSection, numberOrExpression, put, str } from '../lib/yaml.ts'
import { resetChoice, resetLabels } from '../lib/reset.ts'
import RequirementTags from './RequirementTags.vue'
import { resetRequirements } from '../lib/requirements.ts'
import ResetInput from './ResetInput.vue'
import ResetMode from './ResetMode.vue'

const editor = useWorkspace()
const entry = computed(() => editor.selected!)
const general = computed(() => editor.inv!.general)
const config = computed(() => entry.value.config)
const resetLabel = (mode: string, time: string) => resetLabels[resetChoice(mode, time)] ?? mode
const defaultFormat = computed(() =>
  str(child(editor.config, 'use-times')['default-reset-time-format'], 'yyyy-MM-dd HH:mm:ss'),
)
const shared = computed(() =>
  str(
    config.value['shared-use-times'] ??
      general.value['shared-use-times'] ??
      config.value['use-times-group'] ??
      general.value['use-times-group'],
  ),
)
const groupPath = computed(() => 'shared_use_times/' + shared.value + '.yml')
const group = computed(() => (shared.value ? companion(editor.files, groupPath.value) : undefined))
const common = computed(
  () =>
    isSection(config.value.limits) ||
    isSection(general.value.limits) ||
    isSection(group.value?.limits),
)
const rows = computed(() =>
  directions.map(dir => {
    const key = common.value ? 'limits' : dir + '-limits'
    const owner = [config.value, general.value, group.value].find(section =>
      isSection(section?.[key]),
    )
    const values = child(owner, key)
    // Local reset keys use the legacy spelling first. Shared counters read
    // reset rules exclusively from their group and use the newer spelling first.
    function resetKey(suffix: string) {
      const legacy = dir + '-limits-reset-' + suffix
      const current = dir + '-times-reset-' + suffix
      if (shared.value) {
        return group.value?.[current] == null && group.value?.[legacy] != null ? legacy : current
      }
      return (config.value[legacy] ?? general.value[legacy]) != null ? legacy : current
    }

    const modeKey = resetKey('mode')
    const timeKey = resetKey('time')
    const source = shared.value ? group.value : config.value
    const mode = str(source?.[modeKey])
    const formatKey = dir + '-times-reset-time-format'
    return {
      key,
      dir,
      label: dir === 'buy' ? t('购买') : t('出售'),
      values,
      modeKey,
      timeKey,
      player: str(values.default),
      global: str(values.global),
      mode,
      time: str(source?.[timeKey]),
      formatKey,
      format: str(source?.[formatKey]),
    }
  }),
)
type Row = (typeof rows.value)[number]

function limit(row: Row, field: 'player' | 'global', event: Event) {
  const input = event.target as HTMLInputElement
  const value = input.value.trim()
  if (value === row[field]) return
  if (
    value &&
    Number.isFinite(Number(value)) &&
    (Number(value) < -1 || !Number.isInteger(Number(value)))
  ) {
    input.value = row[field]
    return editor.notify(t('交易次数需为整数，-1 表示不限。'), true)
  }
  const { key, values } = row
  const player = field === 'player' ? value : row.player
  const global = field === 'global' ? value : row.global
  const path = [...entry.value.path, key]
  const hasConditions = Object.keys(values).some(k => !['global', 'default'].includes(k))
  if (
    !editor.mutate(doc => {
      if (!player && !global && !hasConditions && !general.value[key] && !shared.value) {
        return put(doc, path, undefined)
      }
      if (!isSection(config.value[key]) && (general.value[key] || group.value?.[key])) {
        put(doc, path, values)
      }
      put(doc, [...path, 'default'], player ? numberOrExpression(player, values.default) : -1)
      put(doc, [...path, 'global'], global ? numberOrExpression(global, values.global) : undefined)
    })
  ) {
    input.value = row[field]
  }
}

function reset(row: Row, mode: string, time: string) {
  editor.mutate(doc => {
    put(doc, [...entry.value.path, row.modeKey], mode || undefined)
    put(
      doc,
      [...entry.value.path, row.timeKey],
      (mode && mode !== 'NEVER' && time.trim()) || undefined,
    )
  })
}
</script>

<template>
  <div class="form-stack">
    <p v-if="shared" class="notice">
      {{ t('共享交易次数：{0}。上限调整仅影响当前商品，重置规则由共享文件控制。', shared) }}
      <button v-if="group" class="link" @click="editor.choose(groupPath, 'form')">
        {{ t('打开共享文件') }}
      </button>
      <template v-else>{{ t('导入 {0} 可查看共享值。', groupPath) }}</template>
    </p>
    <p v-if="common" class="notice">{{ t('此商品的购买与出售共用交易次数上限。') }}</p>
    <div class="trade-group" v-for="row in rows" :key="row.dir">
      <strong>
        {{ common && row.dir === 'buy' ? t('购买与出售共用上限') : t('{0}限制', row.label) }}
      </strong>
      <div class="pair" v-if="!common || row.dir === 'buy'">
        <label class="prop-field">
          {{ t('每位玩家') }}
          <input
            :value="row.player"
            @change="limit(row, 'player', $event)"
            :aria-label="t('{0}个人上限', row.label)"
            :placeholder="shared && !group ? t('继承共享设置') : t('不限')"
          />
        </label>
        <label class="prop-field">
          {{ t('全服合计') }}
          <input
            :value="row.global"
            @change="limit(row, 'global', $event)"
            :aria-label="t('{0}全服上限', row.label)"
            :placeholder="shared && !group ? t('继承共享设置') : t('不限')"
          />
        </label>
      </div>
      <small v-if="shared && group">
        <RequirementTags :needs="{ premium: true }" />
        {{ t('{0}重置：{1} {2}', row.label, resetLabel(row.mode, row.time), row.time) }}
      </small>
      <div v-else-if="!shared" class="pair reset-pair">
        <div class="prop-field">
          <span>
            {{ t('{0}重置方式', row.label) }}
            <RequirementTags :needs="resetRequirements(row.mode, row.time)" />
          </span>
          <ResetMode
            :mode="row.mode"
            :value="row.time"
            :title="t('{0}重置方式', row.label)"
            inherit
            @change="(mode, time) => reset(row, mode, time)"
          />
          <label v-if="row.mode.endsWith('CUSTOM')" class="prop-field">
            {{ t('重置时间格式') }}
            <input
              :value="row.format"
              @change="
                editor.setField(
                  [...entry.path, row.formatKey],
                  ($event.target as HTMLInputElement).value.trim() || undefined,
                )
              "
              :placeholder="str(general[row.formatKey], defaultFormat)"
            />
          </label>
        </div>
        <div class="prop-field" v-if="row.mode && row.mode !== 'NEVER'">
          {{
            row.mode.endsWith('TIMER')
              ? t('间隔时长')
              : row.mode === 'RANDOM_PLACEHOLDER'
                ? t('随机占位符 ID')
                : t('重置时间')
          }}
          <small v-if="!row.time" class="danger-text">
            {{ t('请填写{0}重置时间。', row.label) }}
          </small>
          <ResetInput
            :mode="row.mode"
            :value="row.time"
            :title="t('{0}重置时间', row.label)"
            @change="reset(row, row.mode, $event)"
          />
        </div>
      </div>
      <small v-if="!shared && !row.mode && general[row.modeKey]">
        {{
          t(
            '商店默认：{0} {1}',
            resetLabel(str(general[row.modeKey]), str(general[row.timeKey])),
            general[row.timeKey],
          )
        }}
      </small>
    </div>
  </div>
</template>

<style scoped>
.reset-pair {
  align-items: start;
}
.reset-pair .prop-field .prop-field {
  margin-top: 8px;
}
.form-stack {
  container: limits / inline-size;
}
@container limits (max-width:510px) {
  .reset-pair {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
