<script setup>
import { nextTick, onMounted, ref, shallowRef, toRef, useId, useTemplateRef } from 'vue'
import { toElement, useTimer } from '@vuetify/v0'
import { Button, Input, Progress, Tabs } from '@vuetify/v0/components'
import CropSelect from './CropSelect.vue'
import DateField from './DateField.vue'
import { crops, fieldAssignments, getAssignmentError, useFieldsStore } from './stores/fields.js'
import addIcon from './assets/rotation-add.svg'
import clearIcon from './assets/clear-date.svg'
import closeIcon from './assets/rotation-close.svg'
import confirmIcon from './assets/rotation-confirm.svg'
import editIcon from './assets/rotation-edit.svg'
import spinner from './assets/spinner.svg'

const props = defineProps({ field: { type: Object, required: true } })
const emit = defineEmits(['close', 'saved'])
const store = useFieldsStore()
const id = useId()
const title = useTemplateRef('title')
const addButton = useTemplateRef('addButton')
const activeTab = shallowRef('cultures')
const savedRows = fieldAssignments(props.field)
const savedHardwareId = props.field.hardwareId ?? ''
const rows = shallowRef(savedRows)
const hardwareId = shallowRef(savedHardwareId)
const editIndex = shallowRef(-1)
const draft = ref(null)
const saveError = shallowRef('')
const { isActive: saving, start: startSaving } = useTimer(finishSave, { duration: 1000 })
const cropById = new Map(crops.map((crop) => [crop.id, crop]))

const problem = toRef(() => {
  if (!draft.value) return null
  const history = rows.value.filter((_, index) => index !== editIndex.value)
  return getAssignmentError(draft.value, history) ||
    (!draft.value.plantingDate && (editIndex.value < 0 || rows.value[editIndex.value].plantingDate) ? 'planting' : null)
})
const dateError = toRef(() => ({
  overlap: 'Интервал дат пересекается с другим назначением',
  order: 'Дата начала не может быть позже даты окончания',
})[problem.value])
const errorId = toRef(() => dateError.value ? `${id}-date-error` : undefined)
const dirty = toRef(() => hardwareId.value.trim() !== savedHardwareId ||
  rows.value.length !== savedRows.length || rows.value.some((row, index) => row !== savedRows[index]) ||
  (draft.value && !sameCrop(draft.value, rows.value[editIndex.value])))
const canSave = toRef(() => dirty.value && !problem.value)

onMounted(() => title.value?.focus())

function sameCrop(a, b) {
  return b && a.cropId === b.cropId && a.plantingDate === b.plantingDate && a.harvestDate === b.harvestDate
}

function editRow(index = -1) {
  editIndex.value = index
  draft.value = index < 0 ? { cropId: undefined, plantingDate: '', harvestDate: '' } : { ...rows.value[index] }
}

function finishRow(focus = true) {
  draft.value = null
  editIndex.value = -1
  if (focus) nextTick(() => toElement(addButton.value)?.focus())
}

function confirmRow(focus = true) {
  if (!draft.value || problem.value) return

  if (editIndex.value < 0) rows.value = [{ ...draft.value }, ...rows.value]
  else if (!sameCrop(draft.value, rows.value[editIndex.value])) {
    rows.value = rows.value.with(editIndex.value, { ...draft.value })
  }
  finishRow(focus)
}

function removeRow(index) {
  rows.value = rows.value.toSpliced(index, 1)
  nextTick(() => toElement(addButton.value)?.focus())
}

function save() {
  if (saving.value || !canSave.value) return

  confirmRow(false)
  startSaving()
}

function finishSave() {
  const current = fieldAssignments(props.field)
  if ((props.field.hardwareId ?? '') !== savedHardwareId || current.length !== savedRows.length ||
    current.some((row, index) => row !== savedRows[index])) {
    saveError.value = 'Данные поля изменились. Откройте карточку заново.'
    return
  }

  if (!store.saveFieldDetails(props.field.id, { assignments: rows.value, hardwareId: hardwareId.value })) {
    saveError.value = 'Не удалось сохранить изменения поля.'
    return
  }

  emit('saved')
}
</script>

<template>
  <div v-if="saving" class="field-details" aria-busy="true">
    <Progress.Root class="assignment-loading" aria-label="Сохраняем изменения">
      <img :src="spinner" alt="" />
      <span>Сохраняем изменения</span>
    </Progress.Root>
  </div>
  <form v-else class="field-details" :aria-labelledby="`${id}-title`" @submit.prevent="save">
    <header class="rotation-heading">
      <div>Версии поля</div>
      <h2 :id="`${id}-title`" ref="title" tabindex="-1">{{ field.name }}</h2>
      <Button.Root class="icon-button rotation-close" aria-label="Закрыть карточку поля" @click="emit('close')">
        <img :src="closeIcon" alt="" />
      </Button.Root>
    </header>

    <Tabs.Root v-model="activeTab">
      <Tabs.List class="rotation-tabs" aria-label="Карточка поля">
        <Tabs.Item value="cultures">Культуры</Tabs.Item>
        <Tabs.Item value="settings">Настройки</Tabs.Item>
      </Tabs.List>

      <Tabs.Panel value="cultures" class="rotation-pane">
        <div class="rotation-toolbar">
          <h3>Назначить культуры</h3>
          <Button.Root ref="addButton" class="button rotation-add" :disabled="!!draft" aria-label="Добавить культуру"
            @click="editRow()">
            <img :src="addIcon" alt="" /> Культура
          </Button.Root>
        </div>
        <div class="rotation-table-scroll">
          <table class="rotation-table" aria-label="История культур поля">
            <colgroup>
              <col class="rotation-date-column" /><col class="rotation-date-column" />
              <col /><col class="rotation-actions-column" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Дата посадки</th>
                <th scope="col">Дата уборки</th>
                <th scope="col">Культура</th>
                <th scope="col" aria-label="Действия с культурой"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="draft" class="rotation-draft">
                <td>
                  <DateField :id="`${id}-planting`" v-model="draft.plantingDate" label="Дата посадки"
                    compact :required="editIndex < 0 || !!rows[editIndex].plantingDate" :error-id="errorId" />
                </td>
                <td>
                  <DateField :id="`${id}-harvest`" v-model="draft.harvestDate" label="Дата уборки"
                    compact align-end :error-id="errorId" />
                </td>
                <td><CropSelect v-model="draft.cropId" compact :error-id="problem === 'overlap' ? errorId : undefined" /></td>
                <td>
                  <div class="rotation-row-actions">
                    <Button.Root class="icon-button rotation-remove" aria-label="Отменить редактирование строки" @click="finishRow()">
                      <span class="rotation-delete-icon" aria-hidden="true"></span>
                    </Button.Root>
                    <Button.Root class="icon-button rotation-confirm" aria-label="Подтвердить строку" :disabled="!!problem"
                      @click="confirmRow()">
                      <img :src="confirmIcon" alt="" />
                    </Button.Root>
                  </div>
                </td>
              </tr>
              <tr v-if="dateError" class="rotation-error-row">
                <td colspan="4"><span :id="errorId" class="rotation-date-error" role="alert">{{ dateError }}</span></td>
              </tr>
              <template v-for="(row, index) in rows" :key="row.plantingDate || row.harvestDate">
                <tr v-if="!draft || index !== editIndex" class="rotation-saved-row">
                  <td>{{ row.plantingDate || '—' }}</td>
                  <td>{{ row.harvestDate || '—' }}</td>
                  <td>
                    <span class="crop-label">
                      <i class="color-dot" :style="{ backgroundColor: cropById.get(row.cropId).color }"></i>
                      {{ cropById.get(row.cropId).name }}
                    </span>
                  </td>
                  <td>
                    <div class="rotation-row-actions">
                      <Button.Root class="icon-button rotation-edit" :disabled="!!draft" aria-label="Редактировать культуру"
                        @click="editRow(index)"><img :src="editIcon" alt="" /></Button.Root>
                      <Button.Root class="icon-button rotation-remove" :disabled="!!draft" aria-label="Удалить культуру"
                        @click="removeRow(index)"><span class="rotation-delete-icon" aria-hidden="true"></span></Button.Root>
                    </div>
                  </td>
                </tr>
              </template>
              <tr v-if="!draft && !rows.length"><td class="rotation-empty" colspan="4">Культуры пока не назначены</td></tr>
            </tbody>
          </table>
        </div>
      </Tabs.Panel>

      <Tabs.Panel value="settings" class="rotation-pane rotation-settings">
        <h3>Данные для сервиса СКВДУ</h3>
        <Input.Root :id="`${id}-hardware`" v-model="hardwareId" label="Аппаратный ID поля" class="rotation-hardware">
          <label :for="`${id}-hardware`">Аппаратный ID поля</label>
          <Input.Control autocomplete="off" />
          <Button.Root v-if="hardwareId" class="icon-button" aria-label="Очистить аппаратный ID поля" @click="hardwareId = ''">
            <img :src="clearIcon" alt="" />
          </Button.Root>
        </Input.Root>
      </Tabs.Panel>
    </Tabs.Root>

    <p v-if="saveError" class="rotation-save-error" role="alert">{{ saveError }}</p>
    <footer class="rotation-footer">
      <Button.Root class="button button-outline" @click="emit('close')">Закрыть</Button.Root>
      <Button.Root :disabled="!canSave" renderless v-slot="{ attrs }">
        <button v-bind="attrs" type="submit" class="button button-green">Сохранить</button>
      </Button.Root>
    </footer>
  </form>
</template>

<style scoped>
.field-details {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: white;
  box-shadow: -4px 0 16px rgb(68 83 113 / 5%);
}
.rotation-heading { position: relative; padding: 16px 48px 0 16px; color: #475467; }
.rotation-heading h2 { margin: 4px 0 0; color: #101828; font-size: 24px; font-weight: 500; line-height: 32px; }
.rotation-heading h2:focus { outline: none; }
.rotation-heading :deep(.rotation-close) { position: absolute; top: 10px; right: 8px; width: 32px; height: 32px; }
.rotation-tabs { display: flex; align-items: center; padding-inline: 16px; }
.rotation-tabs :deep(button) {
  min-height: 48px;
  padding: 0 16px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #475467;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: .5px;
  text-transform: uppercase;
}
.rotation-tabs :deep([aria-selected="true"]) { border-color: var(--green); color: #5f975f; }
.rotation-pane { display: flex; flex: 1; flex-direction: column; min-height: 0; padding: 0 32px 16px 16px; }
.rotation-pane[hidden] { display: none; }
.rotation-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.rotation-pane h3 { margin: 0; color: var(--muted); font-size: 12px; font-weight: 500; letter-spacing: .25px; text-transform: uppercase; }
.rotation-toolbar :deep(.rotation-add) {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  min-width: 127px;
  padding-inline: 12px 16px;
  border-color: var(--green);
  border-radius: 6px;
  background: #f1fbef;
  color: var(--green);
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: .175px;
  white-space: nowrap;
}
.rotation-toolbar :deep(.rotation-add:hover:not(:disabled)) { background: #e7f4e6; }
.rotation-toolbar :deep(.rotation-add:disabled) { opacity: .5; }
.rotation-table-scroll { min-height: 0; overflow: auto; border: 1px solid var(--line); border-radius: 6px; }
.rotation-table { min-width: 490px; color: #1d2939; }
.rotation-date-column { width: clamp(132px, 23%, 170px); }
.rotation-actions-column { width: 100px; }
.rotation-table thead { position: sticky; top: 0; z-index: 1; box-shadow: 0 1px var(--line); }
.rotation-table th { position: relative; width: auto; height: 42px; padding: 0 16px; border-top: 0; background: white; color: var(--muted); font: inherit; letter-spacing: normal; text-transform: none; }
.rotation-table th:not(:last-child)::after { position: absolute; inset: 50% 0 auto auto; width: 2px; height: 14px; background: #2f2b3d1f; transform: translateY(-50%); content: ''; }
.rotation-table td { height: 52px; padding: 8px 16px; }
.rotation-table tr:last-child td { border-bottom: 0; }
.rotation-draft { background: #f9fafb; }
.rotation-table :is(.rotation-draft td, td:last-child) { padding-inline: 10px; }
.rotation-row-actions { display: flex; align-items: center; justify-content: center; gap: 16px; }
.rotation-row-actions :deep(.icon-button) { flex: none; width: 28px; height: 28px; background: #f2f4f7; }
.rotation-row-actions :deep(.rotation-confirm) { background: var(--green); }
.rotation-row-actions :deep(.rotation-confirm:hover:not(:disabled)) { background: #6da76e; }
.rotation-row-actions :deep(.rotation-confirm:disabled) { opacity: .3; }
.rotation-row-actions :deep(.rotation-edit:hover:not(:disabled)) { background: #e4e7ec; }
.rotation-row-actions :deep(.rotation-remove:not(:disabled):is(:hover, :focus-visible)) { background: #fef3f2; }
.rotation-delete-icon { width: 24px; height: 24px; background: url('./assets/rotation-delete.svg') center no-repeat; }
.rotation-row-actions :deep(.rotation-remove:not(:disabled):is(:hover, :focus-visible) .rotation-delete-icon) {
  background-image: url('./assets/delete-field.svg');
}
@media (hover: hover) {
  .rotation-saved-row:not(:hover):not(:focus-within) .rotation-row-actions { opacity: 0; }
}
.rotation-table .rotation-error-row td { height: auto; padding: 0 10px 6px; background: #f9fafb; }
.rotation-date-error { display: inline-block; padding: 4px 8px; border-radius: 4px; background: white; color: #d92d20; font-size: 12px; box-shadow: 0 2px 5px #10182820; }
.rotation-empty { color: var(--muted); }
.rotation-settings { gap: 16px; padding-top: 12px; overflow: auto; }
.rotation-hardware { position: relative; display: flex; align-items: center; min-height: 40px; border: 1px solid var(--line); border-radius: 6px; }
.rotation-hardware:focus-within { border-color: var(--green); }
.rotation-hardware label { position: absolute; top: -9px; left: 14px; padding: 0 3px; background: white; color: var(--muted); font-size: 12px; }
.rotation-hardware :deep(input) { flex: 1; min-width: 0; padding: 8px 15px; border: 0; background: transparent; color: #1d2939; font-size: 16px; outline: none; }
.rotation-hardware :deep(.icon-button) { flex: none; margin-right: 8px; }
.rotation-save-error { margin: 0 16px 8px; color: #d92d20; }
.rotation-footer { display: flex; justify-content: flex-end; gap: 16px; padding: 24px 16px; background: url('./assets/rotation-footer-line.svg') left top no-repeat; }
.rotation-footer :deep(.button) { letter-spacing: .7px; }
.rotation-footer .button-green:disabled { border-color: #f2f4f7; background: #f2f4f7; color: #98a2b3; opacity: 1; }
@media (max-width: 1200px) { .rotation-pane { padding-right: 16px; } }
@media (max-width: 700px) { .field-details { max-height: 85dvh; } .rotation-footer { padding-block: 16px; } }
</style>
