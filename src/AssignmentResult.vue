<script setup>
import { shallowRef, toRef, useTemplateRef, watch } from 'vue'
import { Dialog } from '@vuetify/v0/components'
import AssignmentNotices from './AssignmentNotices.vue'
import closeIcon from './assets/assignment-error-close.svg'
import divider from './assets/assignment-error-divider.svg'
import downloadIcon from './assets/assignment-error-download.svg'

const props = defineProps({
  result: Object,
  activeTab: { type: String, required: true },
})
const noticesHost = useTemplateRef('noticesHost')
const errorsOpen = shallowRef(false)
const noticesByTab = shallowRef({ fields: [], 'fields-2': [] })
let nextNoticeId = 0
const failedFields = toRef(() => props.result?.failedFields ?? [])
const reportHref = toRef(() => {
  const names = failedFields.value.map(({ name }) => name).join('\n')
  return 'data:text/plain;charset=utf-8,' + encodeURIComponent(names)
})
watch(() => props.result, (result) => {
  if (!result) return

  const { assignedCount, failedFields, tab } = result
  const notices = []
  if (assignedCount) notices.push({ id: ++nextNoticeId, count: assignedCount, isError: false })
  if (failedFields.length) notices.push({ id: ++nextNoticeId, count: failedFields.length, isError: true })
  const current = noticesByTab.value
  noticesByTab.value = {
    ...current,
    [tab]: tab === 'fields' ? [...notices.reverse(), ...current[tab]] : notices,
  }
  errorsOpen.value = tab === props.activeTab && failedFields.length > 0
})

watch(() => props.activeTab, () => { errorsOpen.value = false })

function dismissNotice(tab, id) {
  const current = noticesByTab.value
  noticesByTab.value = { ...current, [tab]: current[tab].filter((notice) => notice.id !== id) }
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
    <AssignmentNotices v-for="(notices, tab) in noticesByTab" :key="tab" :notices="notices"
      :active="tab === activeTab" :stacked="tab === 'fields'" @dismiss="dismissNotice(tab, $event)" />
  </Teleport>
</template>
