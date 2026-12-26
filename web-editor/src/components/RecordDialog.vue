<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '../lib/i18n.ts'
import { colorNames, vanilla } from '../lib/inputs.ts'
import { type ItemRecord, packRecord, unpackRecord } from '../lib/itemRecords.ts'
import DialogShell from './DialogShell.vue'
import ChoiceInput from './ChoiceInput.vue'
import Icon from './Icon.vue'

const props = defineProps<{
  record: ItemRecord
  value: string
  component: boolean
  provider: string
}>()
const emit = defineEmits<{ close: []; save: [value: string] }>()
const type = props.record
const fields = ref(unpackRecord(props.value, type))
const effect = ['effect', 'foodEffect', 'stew'].includes(type)
const names = {
  effect: t('药水效果'),
  foodEffect: t('食物效果'),
  stew: t('迷之炖菜效果'),
  pattern: t('旗帜图案'),
  tool: t('挖掘规则'),
  image: t('基岩版图标'),
  hook: t('第三方物品'),
  namespace: t('第三方物品'),
}
const switches = [t('环境效果'), t('显示粒子'), t('显示图标')]
const prefix = props.component ? 'minecraft:' : ''
const options = effect
  ? vanilla('effect', !props.component, prefix)
  : type === 'pattern'
    ? vanilla('banner_pattern', !props.component, prefix)
    : vanilla('blockstates', false, prefix)
const packed = computed(() => packRecord(fields.value, type))
const valid = computed(() => {
  if (!fields.value[0]?.trim() || !fields.value[1]?.trim()) return false
  if (effect) {
    if (!/^-?\d+$/.test(fields.value[1])) return false
    if (type !== 'stew' && !/^\d+$/.test(fields.value[2])) return false
    if (type === 'foodEffect') {
      return fields.value[6] !== '' && +fields.value[6] >= 0 && +fields.value[6] <= 1
    }
  }
  if (type === 'tool') {
    return (
      Number.isFinite(Number(fields.value[1])) && fields.value[0].split(',').every(b => b.trim())
    )
  }
  return true
})

function append(id: string) {
  if (!id.trim()) return
  const current = fields.value[0]
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  fields.value[0] = [...new Set([...current, id.trim()])].join(', ')
}
</script>

<template>
  <DialogShell :title="names[type]" @close="emit('close')">
    <form id="record-form" class="form-stack" @submit.prevent="valid && emit('save', packed)">
      <template v-if="effect || type === 'pattern'">
        <div class="prop-field">
          {{ effect ? t('效果 ID') : t('图案') }}
          <ChoiceInput
            :label="effect ? t('效果 ID') : t('图案')"
            :value="fields[0]"
            :options="options.options"
            :labels="options.labels"
            @change="fields[0] = $event"
          />
        </div>
        <label v-if="type === 'pattern'" class="prop-field">
          {{ t('颜色') }}
          <select v-model="fields[1]">
            <option v-if="!colorNames.includes(fields[1])">{{ fields[1] }}</option>
            <option v-for="color in colorNames" :key="color">{{ color }}</option>
          </select>
        </label>
        <template v-else>
          <div class="pair">
            <label class="prop-field">
              {{ t('持续时间（游戏刻）') }}
              <input
                type="number"
                required
                min="-1"
                :value="fields[1]"
                @input="fields[1] = ($event.target as HTMLInputElement).value"
              />
            </label>
            <label v-if="type !== 'stew'" class="prop-field">
              {{ t('增幅等级') }}
              <input
                type="number"
                required
                min="0"
                :value="fields[2]"
                @input="fields[2] = ($event.target as HTMLInputElement).value"
              />
            </label>
          </div>
          <small v-if="type !== 'stew'">
            {{ t('增幅等级从 0 开始。0 对应 I 级，1 对应 II 级。') }}
          </small>
          <template v-if="type !== 'stew'">
            <label class="setting-row" v-for="(name, i) of switches" :key="name">
              {{ name }}
              <input
                type="checkbox"
                class="switch"
                :checked="fields[3 + i]?.toLowerCase() === 'true'"
                @change="fields[3 + i] = String(($event.target as HTMLInputElement).checked)"
              />
            </label>
          </template>
          <label v-if="type === 'foodEffect'" class="prop-field">
            {{ t('触发概率（0–1）') }}
            <input
              type="number"
              step="any"
              required
              min="0"
              max="1"
              :value="fields[6]"
              @input="fields[6] = ($event.target as HTMLInputElement).value"
            />
          </label>
        </template>
      </template>
      <template v-else-if="type === 'tool'">
        <label class="prop-field">
          {{ t('适用方块') }}
          <input required v-model="fields[0]" spellcheck="false" />
        </label>
        <ChoiceInput
          :key="fields[0]"
          value=""
          :label="t('添加方块')"
          :placeholder="t('搜索并添加方块')"
          :options="options.options"
          :labels="options.labels"
          @change="append"
        />
        <div class="pair">
          <label class="prop-field">
            {{ t('挖掘速度') }}
            <input
              type="number"
              step="any"
              :value="fields[1]"
              @input="fields[1] = ($event.target as HTMLInputElement).value"
              required
            />
          </label>
          <label class="prop-field">
            {{ t('符合掉落条件') }}
            <select v-model="fields[2]">
              <option value="true">{{ t('是') }}</option>
              <option value="false">{{ t('否') }}</option>
              <option value="null">{{ t('沿用默认设置') }}</option>
            </select>
          </label>
        </div>
      </template>
      <template v-else-if="type === 'image'">
        <div class="record-tabs">
          <button
            type="button"
            v-for="source in ['path', 'url']"
            :key="source"
            :aria-pressed="source === fields[0]"
            @click="fields[0] = source"
          >
            {{ source === 'path' ? t('资源包路径') : 'URL' }}
          </button>
        </div>
        <label class="prop-field">
          {{ fields[0] === 'path' ? t('资源包路径') : t('图片地址') }}
          <input
            required
            spellcheck="false"
            v-model="fields[1]"
            :placeholder="fields[0] === 'path' ? 'textures/items/diamond' : 'https://…'"
          />
        </label>
        <small>{{ t('预览使用本地材质。外部图片地址仅写入配置。') }}</small>
      </template>
      <template v-else>
        <strong>{{ provider }}</strong>
        <div class="pair">
          <label class="prop-field">
            {{ provider === 'MMOItems' ? t('物品类型') : t('命名空间') }}
            <input
              required
              spellcheck="false"
              v-model="fields[0]"
              :placeholder="provider === 'MMOItems' ? 'AXE' : 'example'"
            />
          </label>
          <label class="prop-field">
            {{ t('物品 ID') }}
            <input required spellcheck="false" v-model="fields[1]" />
          </label>
        </div>
      </template>
      <code class="record-preview">{{ packed }}</code>
    </form>
    <template #footer>
      <button class="btn" @click="emit('close')">{{ t('取消') }}</button>
      <button class="btn purple" type="submit" form="record-form" :disabled="!valid">
        <Icon name="check" />
        {{ t('保存设置') }}
      </button>
    </template>
  </DialogShell>
</template>

<style scoped>
.pair {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.pair > label {
  min-width: 110px;
  flex: 1;
}
.record-preview {
  background: var(--well);
  color: var(--accent-hi);
  border-radius: 4px;
  padding: 10px 12px;
  overflow-wrap: anywhere;
}
.record-tabs {
  display: flex;
  gap: 10px;
}
.record-tabs button {
  padding: 7px 12px;
  border: 1px solid var(--edge);
  border-radius: 4px;
}
.record-tabs button[aria-pressed='true'] {
  background: #49376a;
  color: #fff;
}
</style>
