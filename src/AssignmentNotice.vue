<script setup>
import { onMounted, useTemplateRef, watch } from 'vue'
import { useResizeObserver, useTimer } from '@vuetify/v0'
import { Snackbar } from '@vuetify/v0/components'
import successIcon from './assets/success.svg'
import errorIcon from './assets/assignment-error.svg'

const props = defineProps({
  notice: { type: Object, required: true },
  paused: Boolean,
  measure: Boolean,
  behind: Boolean,
})
const emit = defineEmits(['dismiss', 'resize'])
const card = useTemplateRef('card')
const plural = new Intl.PluralRules('ru')
const fieldWords = { one: 'поле', few: 'поля', many: 'полей', other: 'поля' }
const timer = useTimer(() => emit('dismiss'), { duration: props.notice.isError ? -1 : 8000 })

onMounted(() => {
  timer.start()
  if (props.paused) timer.pause()
})

watch(() => props.paused, (paused) => {
  if (paused) timer.pause()
  else timer.resume()
})

if (props.measure) {
  useResizeObserver(card, ([entry]) => {
    const height = entry.borderBoxSize[0]?.blockSize
    if (height) emit('resize', height)
  }, { box: 'border-box', immediate: true })
}
</script>

<template>
  <div ref="card" class="assignment-notice-card">
    <Snackbar.Root :class="notice.isError ? 'error-toast' : 'success-toast'" :urgent="notice.isError"
      @dismiss="emit('dismiss')">
      <img :src="notice.isError ? errorIcon : successIcon" alt="" />
      <Snackbar.Content v-if="notice.isError">Ошибка назначения культуры и даты для полей: {{ notice.count }}</Snackbar.Content>
      <Snackbar.Content v-else-if="notice.message">{{ notice.message }}</Snackbar.Content>
      <Snackbar.Content v-else>Культура назначена на {{ notice.count }} {{ fieldWords[plural.select(notice.count)] }}</Snackbar.Content>
      <Snackbar.Close class="toast-close" :tabindex="behind ? -1 : 0"
        :aria-label="notice.isError ? 'Закрыть уведомление об ошибке' : 'Закрыть уведомление об успехе'">Закрыть</Snackbar.Close>
    </Snackbar.Root>
  </div>
</template>
