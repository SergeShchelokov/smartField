<script setup>
import { nextTick, shallowRef, toRef, useTemplateRef, watch } from 'vue'
import { createCalendar } from '@vuetify/v0'
import { Button, Popover, Select } from '@vuetify/v0/components'
import calendarIcon from './assets/calendar-date.svg'
import activeCalendarIcon from './assets/calendar-date-active.svg'
import clearDateIcon from './assets/clear-date.svg'
import compactCalendarIcon from './assets/rotation-calendar.svg'
import closeIcon from './assets/calendar-close.svg'
import previousIcon from './assets/calendar-previous.svg'
import nextIcon from './assets/calendar-next.svg'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  min: String,
  max: String,
  required: Boolean,
  alignEnd: Boolean,
  compact: Boolean,
  errorId: String,
})

const date = defineModel({ type: String, required: true })
const isOpen = shallowRef(false)
const days = useTemplateRef('days')
const calendar = createCalendar({
  value: date,
  min: () => props.min,
  max: () => props.max,
  locale: 'ru-RU',
  firstDayOfWeek: 1,
  weekdayFormat: 'short',
  mandatory: true,
  fixedWeeks: true,
})
const { month, weekdays, anchor, isFirst, isLast } = calendar
const year = toRef(() => anchor.value.slice(0, 4))
const monthNumber = toRef(() => anchor.value.slice(5, 7))
const months = Array.from({ length: 12 }, (_, index) => ({
  number: String(index + 1).padStart(2, '0'),
  label: new Date(2026, index, 1).toLocaleString('ru-RU', { month: 'long' }),
}))
const visibleMonth = toRef(() => months[Number(monthNumber.value) - 1].label)
const years = toRef(() => {
  const lastYear = Number(props.max?.slice(0, 4) ?? '9999')
  const firstYear = Math.max(0, Number(props.min?.slice(0, 4) ?? 0), Math.min(Number(year.value), lastYear - 3))
  const count = Math.min(4, lastYear - firstYear + 1)
  return Array.from({ length: count }, (_, index) => String(firstYear + index).padStart(4, '0'))
})
const movements = {
  ArrowLeft: ['day', -1],
  ArrowRight: ['day', 1],
  ArrowUp: ['week', -1],
  ArrowDown: ['week', 1],
  PageUp: ['month', -1],
  PageDown: ['month', 1],
}

watch(isOpen, (value) => {
  if (!value) return
  if (date.value) calendar.goto(date.value)
  else calendar.today()
})

function displayDate(value) {
  return value.split('-').reverse().join('.')
}

function monthIsDisabled(number) {
  const key = `${year.value}-${number}`
  return (props.min && key < props.min.slice(0, 7)) || (props.max && key > props.max.slice(0, 7))
}

function chooseMonth(number) {
  calendar.goto(`${year.value}-${number}`)
}

function chooseYear(value) {
  calendar.goto(`${value}-${monthNumber.value}`)
}

async function moveFocus(event) {
  const movement = movements[event.key]
  if (!movement) return
  event.preventDefault()
  calendar.move(...movement)
  await nextTick()
  days.value?.querySelector('[tabindex="0"]')?.focus()
}

function selectDay(day) {
  calendar.goto(day)
  calendar.select(day)
  isOpen.value = false
}
</script>

<template>
  <div class="date-field" :class="{ 'date-field-compact': compact, 'date-field-invalid': errorId }">
    <label :id="`${id}-label`" :for="id">{{ label }}{{ required ? ' *' : '' }}</label>
    <Popover.Root v-model="isOpen" :position-area="alignEnd ? 'bottom span-left' : 'bottom span-right'" position-try="flip-block">
      <Popover.Activator :id="id" class="date-trigger" aria-haspopup="dialog"
        :aria-labelledby="`${id}-label ${id}-value`" :aria-invalid="errorId ? 'true' : undefined"
        :aria-describedby="errorId">
        <span :id="`${id}-value`" :class="{ 'date-placeholder': compact && !date }">
          {{ compact ? date || 'YYYY-MM-DD' : date ? displayDate(date) : 'дд.мм.гггг' }}
        </span>
        <img :src="compact ? compactCalendarIcon : isOpen ? activeCalendarIcon : calendarIcon" alt="" />
      </Popover.Activator>

      <Popover.Content class="date-picker" :class="{ 'align-end': alignEnd }" role="dialog" :aria-label="label">
        <div class="calendar-heading">
          <span>{{ label }}</span>
          <Button.Root class="calendar-button" aria-label="Закрыть календарь" @click="isOpen = false">
            <img :src="closeIcon" alt="" />
          </Button.Root>
        </div>

        <div class="calendar-nav">
          <div class="calendar-period">
            <Button.Root class="calendar-button" aria-label="Предыдущий месяц" :disabled="isFirst" @click="calendar.prev">
              <img :src="previousIcon" alt="" />
            </Button.Root>
            <Select.Root :model-value="monthNumber" mandatory @update:model-value="chooseMonth">
              <Select.Activator class="calendar-trigger month-trigger" label="Месяц">{{ visibleMonth }}</Select.Activator>
              <Select.Content class="calendar-options" eager>
                <Select.Item v-for="option in months" :id="`${id}-month-${option.number}`" :key="option.number"
                  :value="option.number" :disabled="monthIsDisabled(option.number)" class="calendar-option">
                  {{ option.label }}
                </Select.Item>
              </Select.Content>
            </Select.Root>
            <Button.Root class="calendar-button" aria-label="Следующий месяц" :disabled="isLast" @click="calendar.next">
              <img :src="nextIcon" alt="" />
            </Button.Root>
          </div>
          <div class="calendar-period year-period">
            <Button.Root class="calendar-button" aria-label="Предыдущий год" :disabled="isFirst" @click="calendar.step(-12)">
              <img :src="previousIcon" alt="" />
            </Button.Root>
            <Select.Root :model-value="year" mandatory @update:model-value="chooseYear">
              <Select.Activator class="calendar-trigger" label="Год">{{ year }}</Select.Activator>
              <Select.Content class="calendar-options year-options" eager>
                <Select.Item v-for="option in years" :id="`${id}-year-${option}`" :key="option"
                  :value="option" class="calendar-option">{{ option }}</Select.Item>
              </Select.Content>
            </Select.Root>
            <Button.Root class="calendar-button" aria-label="Следующий год" :disabled="isLast" @click="calendar.step(12)">
              <img :src="nextIcon" alt="" />
            </Button.Root>
          </div>
        </div>

        <div class="calendar-weekdays" aria-hidden="true">
          <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
        </div>
        <div ref="days" class="calendar-days" role="group" :aria-label="`${visibleMonth} ${year}`" @keydown="moveFocus">
          <template v-for="week in month.weeks" :key="week[0].iso">
            <button v-for="day in week" :key="day.iso" class="calendar-button calendar-day" type="button"
              :class="{ 'outside-month': day.outside }"
              :disabled="day.disabled" :tabindex="day.focused ? 0 : -1" :aria-pressed="day.selected"
              :aria-label="displayDate(day.iso)" @click="selectDay(day.iso)">
              {{ day.day }}
            </button>
          </template>
        </div>
        <Button.Root v-if="compact && date" class="calendar-clear"
          @click="date = ''; isOpen = false">Очистить дату</Button.Root>
      </Popover.Content>
    </Popover.Root>
    <Button.Root v-if="date && !compact" class="icon-button clear-date" :aria-label="`Очистить: ${label.toLowerCase()}`" @click="date = ''">
      <img :src="clearDateIcon" alt="" />
    </Button.Root>
  </div>
</template>

<style scoped>
.date-field {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: 6px;
}
.date-field:focus-within { border-color: var(--green); }
.date-field label {
  position: absolute;
  top: -10px;
  left: 10px;
  padding: 0 4px;
  background: white;
  color: var(--muted);
  font-size: 12px;
}
.date-trigger {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  height: 38px;
  padding: 0 12px;
  border: 0;
  border-radius: 5px;
  color: #1d2939;
  background: white;
  text-align: left;
}
.date-field :deep(.clear-date) { flex: 0 0 32px; height: 30px; margin-right: 4px; }
.date-field-compact { width: min(100%, 138px); }
.date-field-compact label { width: 1px; height: 1px; padding: 0; clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
.date-field-compact .date-trigger { height: 30px; padding: 0 10px; background: transparent; white-space: nowrap; }
.date-field-invalid { border-color: #f97066; }
.date-placeholder { color: #98a2b3; }
.calendar-clear { margin-top: 8px; padding: 4px 0; border: 0; background: none; color: #475467; }
.date-picker {
  justify-self: start;
  width: min(335px, calc(100vw - 32px));
  max-height: 75dvh;
  margin-block: 6px !important;
  padding: 16px;
  overflow: auto;
  border: 1px solid #d0d5dd;
  border-radius: 6px;
  background: white;
  color: #1d2939;
  box-shadow: 0 0 7px #10182812;
}
.date-picker.align-end { justify-self: end; }
.calendar-heading, .calendar-nav, .calendar-period {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.calendar-heading { color: #475467; font-weight: 600; text-transform: uppercase; }
.calendar-nav { gap: 12px; margin: 8px 0; }
.calendar-period { flex: 0 1 138px; min-width: 0; }
.year-period { flex-basis: 121px; }
.date-picker :deep(.calendar-button),
.date-picker :deep(.calendar-trigger) {
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  min-height: 24px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
}
.calendar-period :deep(.calendar-button) { flex: 0 0 25px; height: 25px; }
.calendar-period :deep(.calendar-button:disabled) { opacity: .5; }
.calendar-period :deep(.calendar-trigger) { flex: 1; min-width: 0; min-height: 35px; }
.calendar-period :deep(.month-trigger) { text-transform: capitalize; }
.date-picker :deep(.calendar-button:not(:disabled):hover),
.date-picker :deep(.calendar-trigger:hover),
.date-picker :deep(.calendar-trigger[aria-expanded="true"]) { background: #f2f4f7; }
.date-picker :deep(.calendar-options) {
  align-self: start;
  justify-self: anchor-center;
  width: 128px;
  max-height: min(329px, 65dvh);
  margin-block: 10px !important;
  padding: 6px 0;
  overflow-y: auto;
  border: 0;
  border-radius: 8px;
  background: white;
  color: #344054;
  box-shadow: -1px 4px 12px #0000001f;
  scrollbar-width: none;
}
.date-picker :deep(.year-options) { max-height: min(174px, 65dvh); }
.date-picker :deep(.calendar-option) {
  display: grid;
  place-items: center;
  min-height: 40px;
  padding: 8px 12px;
  border-radius: 6px;
  line-height: 24px;
  text-transform: capitalize;
  cursor: pointer;
}
.date-picker :deep(.calendar-option[aria-disabled="true"]) { color: #98a2b3; cursor: default; }
.date-picker :deep(.calendar-option:hover:not([aria-disabled="true"])),
.date-picker :deep(.calendar-option[data-highlighted]),
.date-picker :deep(.calendar-option[aria-selected="true"]) { background: #f2f4f7; }
.calendar-weekdays, .calendar-days { display: grid; text-align: center; }
.calendar-weekdays, .calendar-days { grid-template-columns: repeat(7, minmax(0, 1fr)); }
.calendar-weekdays { align-items: center; min-height: 35px; border-bottom: 1px solid var(--line); text-transform: capitalize; }
.calendar-days { gap: 5px 0; grid-auto-rows: 40px; justify-items: center; padding-top: 6px; }
.calendar-days :deep(.calendar-day) { width: 40px; max-width: 100%; height: 40px; border-radius: 50%; }
.calendar-days :deep(.calendar-day:disabled) { color: #98a2b3; }
.calendar-days :deep(.outside-month:disabled) { color: #d0d5dd; }
.date-picker :deep(.calendar-day[aria-pressed="true"]),
.date-picker :deep(.calendar-day[aria-pressed="true"]:hover) {
  background: var(--green);
  color: white;
}
@media (min-height: 660px) {
  .date-picker { overflow: visible; }
  .date-picker::before {
    position: absolute;
    top: -9px;
    left: 16px;
    width: 16px;
    height: 16px;
    border-top: 1px solid #d0d5dd;
    border-left: 1px solid #d0d5dd;
    background: white;
    rotate: 45deg;
    pointer-events: none;
    content: '';
  }
  .date-picker.align-end::before { left: auto; right: 16px; }
}
</style>
