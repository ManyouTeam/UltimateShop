<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed } from 'vue'
import { useWorkspace } from '../workspace.ts'
import { targetsFor } from '../lib/formatTargets.ts'
import { ruleDescription } from '../lib/formats.ts'
import { clickLabels } from '../lib/inputs.ts'
import { child, section, str } from '../lib/yaml.ts'
import OptionIcon from './OptionIcon.vue'
import Icon from './Icon.vue'

const editor = useWorkspace()
const ctx = computed(() => editor.form)
const data = computed(() => section(ctx.value.data))
const condition = computed(() => ['conditions', 'condition'].includes(ctx.value.kind))
const single = computed(() => ['action', 'condition'].includes(ctx.value.kind))
const info = computed(() => ruleDescription(data.value, condition.value))
const links = computed(() => targetsFor(ctx.value))
const options = computed(() => {
  const k = condition.value ? 'condition' : 'action'
  const parent = ctx.value.path.at(-3)
  if (k === 'action' && parent === 'cancel-actions') return t('取消输入后依次执行')
  if (condition.value)
    return t('默认要求同时满足所有条件。可嵌套「满足任一条件」和「条件取反」以组合多项判断。')
  return t('动作按列表顺序执行。每个动作可单独指定点击方式、交易次数和客户端类型。')
})
</script>

<template>
  <section class="format-panel">
    <template v-if="single">
      <div class="rule-name">
        <OptionIcon :name="info.icon || 'file'" />
        <strong>{{ info.title }}</strong>
        <code>{{ data.type }}</code>
        <small v-if="data['click-type']">
          {{ clickLabels[str(data['click-type'])] || data['click-type'] }}
        </small>
        <span v-if="data['java-only']">Java</span>
        <span v-if="data['bedrock-only']">{{ t('基岩版') }}</span>
      </div>
      <div v-if="links.length" class="shortcuts">
        <button
          v-for="link of links"
          :key="link.name"
          :aria-label="link.name"
          @click="editor.openTarget(link)"
        >
          <OptionIcon :name="String(link.path.at(-1))" :size="19" />
          {{ link.name }}
          <span v-if="link.exists">
            {{ Object.keys(child(data, str(link.path.at(-1)))).length }}
          </span>
          <Icon v-else name="plus" :size="14" />
        </button>
      </div>
    </template>
    <template v-else>
      <div v-if="editor.fieldKeys.length" class="rule-name">
        <OptionIcon :name="condition ? 'branch' : 'bolt'" />
        <strong>{{ condition ? t('条件组') : t('动作序列') }}</strong>
        <code>{{ editor.fieldKeys.length }}</code>
      </div>
      <small>{{ options }}</small>
    </template>
  </section>
</template>

<style scoped>
.rule-name {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.rule-name strong {
  font-size: 16px;
}
.rule-name code {
  color: var(--accent-hi);
  font-size: 14px;
}
</style>
