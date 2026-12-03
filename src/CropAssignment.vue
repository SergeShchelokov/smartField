<script setup>
import { shallowRef, toRef, watch } from 'vue'
import { useDelay } from '@vuetify/v0'
import { Dialog, Progress, Select } from '@vuetify/v0/components'
import DateField from './DateField.vue'
import { crops, useFieldsStore } from './stores/fields.js'
import closeIcon from './assets/drawer-close.svg'
import chevronIcon from './assets/select-chevron.svg'
import spinner from './assets/spinner.svg'

const open = defineModel({ type: Boolean, required: true })
const emit = defineEmits(['saved'])
const store = useFieldsStore()
const cropId = shallowRef()
const plantingDate = shallowRef('')
const harvestDate = shallowRef('')
const saving = shallowRef(false)
const delay = useDelay(undefined, { openDelay: 2000 })
const canSave = toRef(() => Boolean(cropId.value && harvestDate.value && harvestDate.value >= plantingDate.value))

watch(open, (value) => {
  if (!value) return
  cropId.value = undefined
  plantingDate.value = ''
  harvestDate.value = ''
})

function setOpen(value) {
  if (!saving.value) open.value = value
}

async function save() {
  if (saving.value || !canSave.value || !store.selectedIds.length) return

  const tab = store.activeTab
  const fieldIds = [...store.selectedIds]
  const assignment = { cropId: cropId.value, plantingDate: plantingDate.value, harvestDate: harvestDate.value }
  saving.value = true
  await delay.start(true)
  const result = store.assignCrop(fieldIds, assignment, tab)
  open.value = false
  saving.value = false
  emit('saved', { ...result, tab })
}
</script>

<template>
  <Dialog.Root :model-value="open" @update:model-value="setOpen">
    <Dialog.Content class="assignment" :close-on-click-outside="!saving" :blocking="saving" :scrim="false"
      :aria-busy="saving" @cancel="saving && $event.preventDefault()">
      <Progress.Root v-if="saving" class="assignment-loading" indeterminate aria-label="Добавляем культуру на поля">
        <img :src="spinner" alt="" />
        <span>Добавляем культуру на поля</span>
      </Progress.Root>

      <form v-else class="assignment-form" @submit.prevent="save">
        <header class="assignment-heading">
          <Dialog.Title class="assignment-title" tabindex="-1" autofocus>Назначение культур на поля</Dialog.Title>
          <Dialog.Close class="icon-button" aria-label="Закрыть панель">
            <img :src="closeIcon" alt="" />
          </Dialog.Close>
        </header>

        <div class="assignment-fields">
          <p class="assignment-caption">Выберите дату начала и уборки культуры</p>
          <div v-if="open" class="date-grid">
            <DateField id="planting-date" v-model="plantingDate" label="Дата посадки" :max="harvestDate || undefined" />
            <DateField id="harvest-date" v-model="harvestDate" label="Дата уборки" :min="plantingDate || undefined" required align-end />
          </div>

          <Select.Root v-model="cropId" mandatory>
            <Select.Activator class="crop-select" aria-label="Культура">
              <Select.Value v-slot="{ selectedValue }">
                <template v-for="crop in crops" :key="crop.id">
                  <span v-if="crop.id === selectedValue" class="crop-label">
                    <i class="color-dot" :style="{ backgroundColor: crop.color }"></i>{{ crop.name }}
                  </span>
                </template>
              </Select.Value>
              <Select.Placeholder>Выберите культуру</Select.Placeholder>
              <img class="select-chevron" :src="chevronIcon" alt="" />
            </Select.Activator>
            <Select.Content class="crop-options">
              <Select.Item v-for="crop in crops" :id="crop.id" :key="crop.id" :value="crop.id" class="crop-option">
                <i class="color-dot" :style="{ backgroundColor: crop.color }"></i>{{ crop.name }}
              </Select.Item>
            </Select.Content>
          </Select.Root>
        </div>

        <footer class="assignment-footer">
          <Dialog.Close class="button button-outline" aria-label="Закрыть">Закрыть</Dialog.Close>
          <button type="submit" class="button button-green" :disabled="!canSave">
            Сохранить
          </button>
        </footer>
      </form>
    </Dialog.Content>
  </Dialog.Root>
</template>
