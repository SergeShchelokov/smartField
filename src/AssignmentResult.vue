<script setup>
import { shallowRef, toRef, useTemplateRef, watch } from 'vue'
import { useDelay } from '@vuetify/v0'
import { Dialog, Snackbar } from '@vuetify/v0/components'
import successIcon from './assets/success.svg'
import errorIcon from './assets/assignment-error.svg'
import closeIcon from './assets/assignment-error-close.svg'
import divider from './assets/assignment-error-divider.svg'
import downloadIcon from './assets/assignment-error-download.svg'

const props = defineProps({ result: Object })
const noticesHost = useTemplateRef('noticesHost')
const savedCount = shallowRef(0)
const errorsOpen = shallowRef(false)
const errorVisible = shallowRef(false)
const failedFields = toRef(() => props.result?.failedFields ?? [])
const plural = new Intl.PluralRules('ru')
const fieldWords = { one: 'поле', few: 'поля', many: 'полей', other: 'поля' }
const reportHref = toRef(() => {
  const names = failedFields.value.map(({ name }) => name).join('\n')
  return 'data:text/plain;charset=utf-8,' + encodeURIComponent(names)
})
const toastDelay = useDelay(() => { savedCount.value = 0 }, { openDelay: 8000 })

watch(() => props.result, (result) => {
  toastDelay.stop()
  savedCount.value = result?.assignedCount ?? 0
  errorVisible.value = Boolean(failedFields.value.length)
  errorsOpen.value = errorVisible.value
  if (savedCount.value) toastDelay.start(true)
}, { immediate: true })

function dismissSuccess() {
  toastDelay.stop()
  savedCount.value = 0
}
</script>

<template>
  <Dialog.Root v-model="errorsOpen">
    <Dialog.Content class="assignment-error-dialog" :close-on-click-outside="false" :scrim="false">
      <section class="assignment-error-card">
        <header class="assignment-error-heading">
          <Dialog.Title tabindex="-1" autofocus>Ошибка назначения даты</Dialog.Title>
          <Dialog.Close class="icon-button" aria-label="Закрыть окно">
            <img :src="closeIcon" alt="" />
          </Dialog.Close>
          <img class="assignment-error-divider" :src="divider" alt="" />
        </header>

        <Dialog.Description class="assignment-error-description">
          На эти поля не удалось назначить дату. Новый период пересекается с ранее назначенным.
          Назначьте другую дату для этих полей или измените ранее назначенную.
        </Dialog.Description>
        <ul class="assignment-error-list" aria-label="Поля с пересечением дат" tabindex="0">
          <li v-for="field in failedFields" :key="field.id">
            <i class="color-dot" :style="{ backgroundColor: field.color }"></i>
            <span>{{ field.name }}</span>
          </li>
        </ul>

        <footer class="assignment-error-footer">
          <span>Всего полей: <span class="assignment-error-count">{{ failedFields.length }}</span></span>
          <Dialog.Close class="button button-outline">Закрыть</Dialog.Close>
          <a class="button button-green" :href="reportHref" download="поля-с-ошибкой.txt">
            <img :src="downloadIcon" alt="" /> Скачать как TXT
          </a>
        </footer>
      </section>
      <div ref="noticesHost" class="assignment-notices-host"></div>
    </Dialog.Content>
  </Dialog.Root>

  <Teleport :to="noticesHost ?? 'body'" :disabled="!errorsOpen || !noticesHost">
    <div class="assignment-notices">
      <Transition name="assignment-notice">
        <Snackbar.Root v-if="savedCount" class="success-toast" @dismiss="dismissSuccess"
          @mouseenter="toastDelay.pause()" @mouseleave="toastDelay.resume()">
          <img :src="successIcon" alt="" />
          <Snackbar.Content>Культура назначена на {{ savedCount }} {{ fieldWords[plural.select(savedCount)] }}</Snackbar.Content>
          <Snackbar.Close class="toast-close" aria-label="Закрыть уведомление об успехе">Закрыть</Snackbar.Close>
        </Snackbar.Root>
      </Transition>
      <Transition name="assignment-notice">
        <Snackbar.Root v-if="errorVisible" class="error-toast" urgent @dismiss="errorVisible = false">
          <img :src="errorIcon" alt="" />
          <Snackbar.Content>Ошибка назначения культуры и даты для полей: {{ failedFields.length }}</Snackbar.Content>
          <Snackbar.Close class="toast-close" aria-label="Закрыть уведомление об ошибке">Закрыть</Snackbar.Close>
        </Snackbar.Root>
      </Transition>
    </div>
  </Teleport>
</template>
