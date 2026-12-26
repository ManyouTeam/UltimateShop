import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cronText,
  cronValue,
  readSchedule,
  resetChoice,
  resetError,
  scheduleExpression,
  switchReset,
} from '../src/lib/reset.ts'

test('Cron is edited as a schedule and stored as a quoted UltimateShop placeholder', () => {
  const reset = switchReset('cron', 'TIMED', '19:35:02')
  assert.deepEqual(reset, { mode: 'COOLDOWN_CUSTOM', time: '{cron_"2 35 19 * * ?"}' })
  assert.equal(resetChoice(reset.mode, reset.time), 'cron')
  assert.equal(resetChoice('COOLDOWN_CUSTOM', '%server_date%'), 'COOLDOWN_CUSTOM')
  assert.equal(switchReset('cron', 'TIMED', '09:00:00', true).mode, 'CUSTOM')
  assert.equal(switchReset('TIMED', reset.mode, reset.time).time, '19:35:02')
  assert.equal(cronText('{cron_"0 0 0 ? * 5"}'), '0 0 0 ? * 5')
  assert.equal(readSchedule('0 0 0 ? * 5').weekday, 'THU')
  assert.equal(readSchedule('0 0 0 ? * 1').weekday, 'SUN')
  for (const kind of ['daily', 'weekly', 'monthly'] as const) {
    const expr = scheduleExpression(kind, '08:09:12', 'THU', '15')
    const parsed = readSchedule(expr)
    assert.equal(parsed.kind, kind)
    assert.equal(parsed.time, '08:09:12')
    assert.equal(resetError('COOLDOWN_CUSTOM', cronValue(expr)), '')
    assert.equal(scheduleExpression(kind, parsed.time, parsed.weekday, parsed.date), expr)
  }
})

test('advanced Quartz rules stay editable without accepting malformed schedules', () => {
  for (const expr of [
    '0 0 12 ? * MON-FRI',
    '0 0 0 L * ?',
    '0 15 8 ? JAN,JUL MON#2 2028',
    '0 0/10 * ? * 6L',
  ]) {
    assert.equal(readSchedule(expr).kind, 'custom')
    assert.equal(resetError('COOLDOWN_CUSTOM', cronValue(expr)), '')
    assert.equal(switchReset('cron', 'COOLDOWN_CUSTOM', cronValue(expr)).time, cronValue(expr))
  }
  for (const expr of [
    '0 8 * * *',
    '0 61 12 * * ?',
    '0 0 24 * * ?',
    '0 0 0 * * MON',
    '0 0 9 ? * 8',
    '0 0 0 ? * ?',
  ]) {
    assert.ok(resetError('COOLDOWN_CUSTOM', cronValue(expr)))
  }
})

test('intervals, clock times, offsets and dynamic resets use different ranges', () => {
  assert.equal(resetError('COOLDOWN_TIMER', '48:00:00'), '')
  assert.ok(resetError('TIMED', '24:00:00'))
  assert.ok(resetError('TIMER', '12:00:00;;20:30:00'))
  assert.equal(resetError('COOLDOWN_TIMED', '1:2:12:00:00;;20:30:00'), '')
  assert.equal(switchReset('TIMED', 'COOLDOWN_TIMED', '{random_reset}').time, '{random_reset}')
  assert.equal(switchReset('TIMER', 'COOLDOWN_TIMER', '1:18:00:00').time, '1:18:00:00')
  assert.equal(switchReset('TIMED', 'TIMER', '24:00:00').time, '00:00:00')
})
