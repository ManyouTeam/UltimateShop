<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { t } from '../lib/i18n.ts'
import { useWorkspace } from '../workspace.ts'
import { fileId } from '../lib/files.ts'
import { scopeOf } from '../lib/catalog.ts'
import {
  clockPattern,
  cronText,
  cronValue,
  days,
  dayNames,
  readSchedule,
  resetError,
  scheduleExpression,
  type Schedule,
} from '../lib/reset.ts'
import ClockFields from './ClockFields.vue'
import Icon from './Icon.vue'

const props = defineProps<{ value: string; mode: string; title: string }>()
const emit = defineEmits<{ change: [value: string] }>()
const editor = useWorkspace()
const listId = useId()
const random = computed(() =>
  editor.files.filter(f => scopeOf(f.path).id === 'random').map(f => fileId(f.path)),
)
const timed = computed(() => props.mode.endsWith('TIMED'))
const interval = computed(() => props.mode.endsWith('TIMER'))
const times = computed(() => (props.value || '00:00:00').split(';;'))
const plain = computed(
  () =>
    times.value.every(value => clockPattern.test(value)) &&
    !resetError(props.mode, props.value || '00:00:00'),
)
const expression = computed(() =>
  props.mode.endsWith('CUSTOM') ? cronText(props.value) : undefined,
)
const cron = computed(() => readSchedule(expression.value ?? ''))
const manual = ref(false)
const customCron = ref(false)
const error = computed(() => (props.value ? resetError(props.mode, props.value) : ''))
watch(
  () => props.mode,
  () => {
    manual.value = false
    customCron.value = false
  },
)

function setTime(index: number, value: string) {
  const list = times.value.slice()
  if (value) {
    list[index] = value
  } else {
    list.splice(index, 1)
  }
  emit('change', list.join(';;'))
}

function setClock(index: number, clock: string) {
  setTime(index, [...times.value[index].split(':').slice(0, -3), clock].join(':'))
}

function offset(index: number, part: number, e: Event) {
  const parts = times.value[index].split(':')
  parts[part] = String(Math.max(0, Math.trunc(Number((e.target as HTMLInputElement).value))))
  setTime(index, parts.join(':'))
}

function setSchedule(
  kind: Schedule,
  time = cron.value.time,
  weekday = cron.value.weekday,
  date = cron.value.date,
) {
  customCron.value = kind === 'custom'
  if (!customCron.value) {
    emit('change', cronValue(scheduleExpression(kind, time, weekday, date)))
  }
}

function setCron(event: Event) {
  const raw = (event.target as HTMLInputElement).value.trim()
  emit('change', cronValue(cronText(raw) ?? raw))
}

function useClock() {
  if (!plain.value) {
    emit('change', '00:00:00')
  }
  manual.value = false
}
</script>

<template>
  <div class="reset-input">
    <template v-if="mode === 'RANDOM_PLACEHOLDER'">
      <input
        :aria-label="title"
        :list="listId"
        :value="value"
        :placeholder="t('随机占位符 ID')"
        @change="emit('change', ($event.target as HTMLInputElement).value)"
      />
      <datalist :id="listId">
        <option v-for="id in random" :key="id">{{ id }}</option>
      </datalist>
    </template>
    <template v-else-if="expression !== undefined">
      <div class="schedule">
        <select
          :aria-label="title + ' · ' + t('重置周期')"
          :value="customCron ? 'custom' : cron.kind"
          @change="setSchedule(($event.target as HTMLSelectElement).value as Schedule)"
        >
          <option value="daily">{{ t('每日') }}</option>
          <option value="weekly">{{ t('每周') }}</option>
          <option value="monthly">{{ t('每月') }}</option>
          <option value="custom">{{ t('自定义') }}</option>
        </select>
        <select
          v-if="!customCron && cron.kind === 'weekly'"
          :aria-label="title + ' · ' + t('星期')"
          :value="cron.weekday"
          @change="setSchedule('weekly', cron.time, ($event.target as HTMLSelectElement).value)"
        >
          <option v-for="d in days" :key="d" :value="d">{{ dayNames[d] }}</option>
        </select>
        <select
          v-if="!customCron && cron.kind === 'monthly'"
          :aria-label="title + ' · ' + t('日期')"
          :value="cron.date"
          @change="
            setSchedule(
              'monthly',
              cron.time,
              cron.weekday,
              ($event.target as HTMLSelectElement).value,
            )
          "
        >
          <option v-for="d in 31" :key="d" :value="d">{{ d }}</option>
        </select>
      </div>
      <ClockFields
        v-if="!customCron && cron.kind !== 'custom'"
        :title="title"
        :value="cron.time"
        @change="setSchedule(cron.kind, $event)"
      />
      <input
        v-else
        class="cron-expression"
        :aria-label="title + ' · ' + t('Quartz 表达式')"
        :value="expression"
        spellcheck="false"
        placeholder="0 0 0 ? * MON"
        @change="setCron"
      />
      <code>{{ value }}</code>
      <small>{{ t('付费版 · 使用 Quartz 格式，保存时自动添加 Cron 占位符。') }}</small>
    </template>
    <template v-else-if="timed || interval">
      <template v-if="plain && !manual">
        <div class="time-entry" v-for="(time, i) in times" :key="i">
          <div class="schedule" v-if="time.split(':').length > 3">
            <label v-for="(part, j) in time.split(':').slice(0, -3)" :key="j">
              {{ time.split(':').length - j === 5 ? t('月') : t('天') }}
              <input type="number" min="0" :value="part" @change="offset(i, j, $event)" />
            </label>
            <button
              class="icon-btn"
              :title="t('移除首项')"
              @click="setTime(i, time.slice(time.indexOf(':') + 1))"
            >
              <Icon name="minus" :size="15" />
            </button>
          </div>
          <div class="schedule">
            <ClockFields
              :title="title + (times.length > 1 ? ' ' + (i + 1) : '')"
              :value="time"
              :interval="interval"
              @change="setClock(i, $event)"
            />
            <button
              v-if="times.length > 1"
              class="icon-btn"
              @click="setTime(i, '')"
              :title="t('移除时间')"
            >
              <Icon name="minus" :size="14" />
            </button>
          </div>
          <div class="reset-tools">
            <button
              class="link offset"
              v-if="time.split(':').length < 5"
              @click="setTime(i, '0:' + time)"
            >
              <Icon name="plus" :size="12" />
              {{ time.split(':').length === 3 ? t('天数') : t('月数') }}
            </button>
            <template v-if="i === times.length - 1">
              <button v-if="timed" class="link" @click="setTime(times.length, '12:00:00')">
                <Icon name="plus" :size="12" />
                {{ t('添加时刻') }}
              </button>
              <button class="link" @click="manual = true">{{ t('表达式输入') }}</button>
            </template>
          </div>
        </div>
      </template>
      <template v-else>
        <input
          :value="value"
          :aria-label="title"
          placeholder="00:00:00"
          @change="emit('change', ($event.target as HTMLInputElement).value.trim())"
        />
        <div class="reset-tools">
          <button class="link" @click="useClock">{{ t('选择时间') }}</button>
        </div>
      </template>
      <small v-if="interval && times[0].split(':').length > 3">
        {{ t('按月或按天设置间隔需要付费版。') }}
      </small>
      <small v-if="timed && times.length > 1">{{ t('多时刻重置需要付费版。') }}</small>
    </template>
    <template v-else>
      <input
        :value="value"
        :aria-label="title"
        :placeholder="mode.endsWith('CUSTOM') ? '%placeholder%' : '00:00:00'"
        @change="emit('change', ($event.target as HTMLInputElement).value.trim())"
      />
      <small v-if="mode.endsWith('CUSTOM')">{{ t('使用返回完整日期和时间的占位符。') }}</small>
      <small v-else-if="mode === 'NEVER'">{{ t('重置方式为「永不重置」时，此值不生效。') }}</small>
    </template>
    <small class="danger-text" v-if="error" role="alert">{{ error }}</small>
  </div>
</template>

<style scoped>
.reset-input,
.time-entry {
  display: grid;
  gap: 7px;
  grid-template-columns: minmax(0, 1fr);
}
.reset-input {
  min-width: 0;
}
.reset-input code {
  font: 13px/1.4 var(--mono);
  color: var(--accent-hi);
  overflow-wrap: anywhere;
}
.reset-input small {
  font: 12px/1.5 var(--sans);
  color: var(--muted);
}
.reset-input .danger-text {
  color: var(--danger);
}
.schedule,
.reset-tools,
.schedule label,
.link {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.schedule label,
.schedule select {
  flex: 1;
  font-size: 13px;
}
.schedule label {
  white-space: nowrap;
}
.schedule input {
  padding: 0 5px;
}
.link {
  font-size: 12px;
  min-height: 22px;
}
.reset-tools {
  gap: 14px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.offset {
  margin-right: auto;
}
.reset-tools:empty {
  display: none;
}
.cron-expression {
  font-family: var(--mono);
}
</style>
