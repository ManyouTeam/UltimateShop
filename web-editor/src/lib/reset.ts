import { localizedLabels, t } from './i18n.ts'

export const resetLabels: Record<string, string> = localizedLabels({
  NEVER: '永不重置',
  TIMER: '间隔时长',
  TIMED: '每日定时',
  RANDOM_PLACEHOLDER: '随机占位符',
  CUSTOM: '自定义日期',
  COOLDOWN_TIMER: '冷却 · 间隔时长',
  COOLDOWN_TIMED: '冷却 · 每日定时',
  COOLDOWN_CUSTOM: '冷却 · 自定义日期',
  cron: 'Cron 定时',
})

export const dayNames = localizedLabels({
  MON: '周一',
  TUE: '周二',
  WED: '周三',
  THU: '周四',
  FRI: '周五',
  SAT: '周六',
  SUN: '周日',
})
export const days = Object.keys(dayNames) as (keyof typeof dayNames)[]
const isWeekday = (value: string) => Object.hasOwn(dayNames, value)
export const clockPattern = /^\d+(?::\d+){2,4}$/
export const two = (n: number | string) => String(n).padStart(2, '0')
export const cronValue = (expression: string) => '{cron_"' + expression.trim() + '"}'

export function cronText(time: string) {
  return /^\{cron_"([^"]*)"\}$/.exec(time.trim())?.[1]
}

// Cron is an editing choice, not a reset-mode the plugin understands.
export function resetChoice(mode: string, time: string) {
  return mode.endsWith('CUSTOM') && cronText(time) !== undefined ? 'cron' : mode
}

export function switchReset(choice: string, current: string, time: string, placeholder = false) {
  const was = resetChoice(current, time)
  if (choice === was) return { mode: current, time }
  if (choice === 'cron') {
    const [h, m, s] = time.split(';;')[0].split(':').slice(-3).map(Number)
    const clock =
      h >= 0 && h <= 23 && m >= 0 && m <= 59 && s >= 0 && s <= 59 ? [s, m, h].join(' ') : '0 0 0'
    return { mode: placeholder ? 'CUSTOM' : 'COOLDOWN_CUSTOM', time: cronValue(clock + ' * * ?') }
  }
  if (/TIME[RD]$/.test(choice)) {
    const timed = choice.endsWith('TIMED')
    if (was === 'cron') {
      const schedule = readSchedule(cronText(time)!)
      if (schedule.kind !== 'custom') return { mode: choice, time: schedule.time }
    }
    const compatible =
      !resetError(choice, time) && time.split(';;').every(value => clockPattern.test(value))
    const dynamic = /TIME[RD]$/.test(current) && /[%{]/.test(time)
    return { mode: choice, time: compatible || dynamic ? time : timed ? '00:00:00' : '01:00:00' }
  }
  if (choice.endsWith('CUSTOM') && current.endsWith('CUSTOM') && was !== 'cron') {
    return { mode: choice, time }
  }
  return { mode: choice, time: '' }
}

export type Schedule = 'daily' | 'weekly' | 'monthly' | 'custom'

export function readSchedule(expression: string) {
  const fields = expression.trim().split(/\s+/)
  const [s, m, h, date, month, weekday] = fields
  let kind: Schedule = 'custom'
  if (
    fields.length === 6 &&
    month === '*' &&
    /^\d+:\d+:\d+$/.test(h + ':' + m + ':' + s) &&
    +h < 24 &&
    +m < 60 &&
    +s < 60
  ) {
    if (date === '*' && weekday === '?') {
      kind = 'daily'
    } else if (date === '?' && (isWeekday(weekday) || /^[1-7]$/.test(weekday))) {
      kind = 'weekly'
    } else if (weekday === '?' && /^\d+$/.test(date) && +date >= 1 && +date <= 31) {
      kind = 'monthly'
    }
  }
  return {
    kind,
    time: kind === 'custom' ? '00:00:00' : [h, m, s].map(two).join(':'),
    weekday: kind === 'weekly' ? (isWeekday(weekday) ? weekday : days[(+weekday + 5) % 7]) : 'MON',
    date: kind === 'monthly' ? String(+date) : '1',
  }
}

export function scheduleExpression(kind: Schedule, time: string, weekday: string, date: string) {
  const clock = time.split(':').reverse().map(Number).join(' ')
  return (
    clock +
    (kind === 'weekly' ? ' ? * ' + weekday : kind === 'monthly' ? ' ' + date + ' * ?' : ' * * ?')
  )
}

// Reject malformed wrappers and out-of-range fields without rewriting advanced
// Quartz modifiers (L, W, #), lists, ranges or the optional year.
function cronError(expression: string) {
  const fields = expression.trim().toUpperCase().split(/\s+/)
  const ranges = [
    [0, 59],
    [0, 59],
    [0, 23],
    [1, 31],
    [1, 12],
    [1, 7],
    [1970, 2199],
  ]
  const months = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')
  const invalid =
    fields.length < 6 ||
    fields.length > 7 ||
    (fields[3] === '?') === (fields[5] === '?') ||
    fields.some((field, index) => {
      if ((index === 3 || index === 5) && field === '?') return false
      const [low, high] = ranges[index]
      const atom = (value: string) =>
        /^\d+$/.test(value)
          ? +value >= low && +value <= high
          : index === 4
            ? months.includes(value)
            : index === 5 && isWeekday(value)
      return field.split(',').some(part => {
        if (
          index === 3 &&
          (/^L(W|-[1-9]\d?W?)?$/.test(part) || (/^\d+W$/.test(part) && atom(part.slice(0, -1))))
        ) {
          return false
        }
        if (
          index === 5 &&
          (part === 'L' || (/(?:L|#[1-5])$/.test(part) && atom(part.replace(/(?:L|#[1-5])$/, ''))))
        ) {
          return false
        }
        const [base, step, extra] = part.split('/')
        if (extra != null || (step != null && (!/^\d+$/.test(step) || +step === 0))) return true
        return base !== '*' && (base.split('-').length > 2 || !base.split('-').every(atom))
      })
    })
  return invalid
    ? t('Quartz 表达式需包含秒、分、时、日、月、星期，年份可选。日期和星期中需有一项设为 ?。')
    : ''
}

export function resetError(mode: string, time: string) {
  const expression = cronText(time)
  if (mode.endsWith('CUSTOM') && (expression !== undefined || time.startsWith('{cron_'))) {
    return cronError(expression ?? '')
  }
  if (!/TIME[RD]$/.test(mode)) return ''
  if (mode.endsWith('TIMER') && time.includes(';;')) return t('间隔时长仅支持一个值。')
  for (const value of time.split(';;')) {
    if (/[%{]/.test(value)) {
      continue
    }
    if (!clockPattern.test(value)) return t('重置时间格式应为 时:分:秒，例如 08:00:00。')
    const [h, m, s] = value.split(':').slice(-3).map(Number)
    if (mode.endsWith('TIMED') && (h > 23 || m > 59 || s > 59)) {
      return t('时刻必须在 00:00:00 至 23:59:59 之间。')
    }
  }
  return ''
}
