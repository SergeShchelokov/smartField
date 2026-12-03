<script setup>
import { computed, nextTick, shallowReactive, shallowRef, toRef, useTemplateRef, watch } from 'vue'
import { createDataTable, toElement, useMediaQuery } from '@vuetify/v0'
import { AlertDialog, Button, Checkbox, Input, Menu, Tabs } from '@vuetify/v0/components'
import AssignmentResult from './AssignmentResult.vue'
import CropAssignment from './CropAssignment.vue'
import FieldDetails from './FieldDetails.vue'
import FieldMap from './FieldMap.vue'
import { formatArea, formatFieldLabel, useFieldsStore } from './stores/fields.js'
import brandIcon from './assets/brand.svg'
import settingsIcon from './assets/settings.svg'
import seasonIcon from './assets/season.svg'
import areaIcon from './assets/area.svg'
import accountIcon from './assets/account.svg'
import bellIcon from './assets/bell.svg'
import bellDot from './assets/bell-dot.svg'
import headerChevron from './assets/header-chevron.svg'
import clearSelectionIcon from './assets/clear-selection.svg'
import fieldBorderIcon from './assets/field-border.svg'
import fieldChevron from './assets/field-chevron.svg'
import addFieldIcon from './assets/field-add.svg'
import lightChevron from './assets/field-add-chevron.svg'
import deleteFieldIcon from './assets/delete-field.svg'
import actionDeleteIcon from './assets/action-delete.svg'
import actionDivider from './assets/action-divider.svg'
import deleteCloseIcon from './assets/drawer-close.svg'
import deleteWarningIcon from './assets/delete-warning.svg'
import fieldMenuIcon from './assets/field-menu.svg'
import fieldMenuNextIcon from './assets/field-menu-next.svg'
import searchIcon from './assets/field-search.svg'
import searchClearIcon from './assets/field-search-clear.svg'
import sortIcon from './assets/field-sort.svg'

const store = useFieldsStore()
const fieldTabs = [
  { value: 'fields', label: 'Список полей' },
  { value: 'fields-2', label: 'Список полей 2' },
]
const activeTab = toRef(store, 'activeTab')
const compactTabs = useMediaQuery('(max-width: 900px)')
const deleteInActionPanel = toRef(() => activeTab.value === 'fields-2')
const searchControl = useTemplateRef('searchControl')
const searchQuery = computed({
  get: () => store.searchQueryByTab[activeTab.value],
  set: (query) => { store.searchQueryByTab[activeTab.value] = query },
})
const sortColumns = [
  { id: 'label', title: 'Название объекта', filterable: true, sort: new Intl.Collator('ru-RU', { numeric: true }).compare },
  { id: 'officialArea', title: 'Официальная, га' },
  { id: 'soilMoisture', title: 'Пенетрометры' },
  { id: 'mappedArea', title: 'Расчётная, га' },
]
const fieldTable = createDataTable({ locale: 'ru-RU', firstSortOrder: 'desc', mandate: true })
fieldTable.columns.onboard(sortColumns.map((column) => ({ ...column, sortable: true })))
const { sortedItems: visibleFields, sort } = fieldTable
const activeSort = toRef(() => sort.columns.value[0])

watch(() => store.fields.map((field) => ({ ...field, label: formatFieldLabel(field) })), (fields) => {
  fieldTable.clear()
  fieldTable.onboard(fields.map((field) => ({ id: field.id, value: field })))
}, { immediate: true })
watch(() => searchQuery.value.trim(), fieldTable.search, { immediate: true })
watch(activeTab, (tab) => {
  const { key, direction } = store.sortByTab[tab]
  sort.reset()
  sort.toggle(key)
  if (direction === 'asc') sort.toggle(key)
}, { immediate: true })

const visibleFieldIds = computed(() => new Set(visibleFields.value.map(({ id }) => id)))
const visibleSelectedIds = computed(() => store.selectedIds.filter((id) => visibleFieldIds.value.has(id)))
const selectedCount = toRef(() => store.selectedIds.length)
const hoveredFieldId = shallowRef()
const assignmentOpen = shallowRef(false)
const deleteOpen = shallowRef(false)
const deleteIds = shallowRef([])
const assignmentResult = shallowRef(null)
const editedFieldIds = shallowReactive({ fields: undefined, 'fields-2': undefined })
const editedFields = toRef(() => fieldTabs.map(({ value }) => ({
  tab: value,
  field: store.fields.find(({ id }) => id === editedFieldIds[value]),
})).filter(({ field }) => field))
const editingActiveTab = toRef(() => editedFields.value.some(({ tab }) => tab === activeTab.value))
const fieldMap = useTemplateRef('fieldMap')
const formatMoisture = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 }).format

function toggleSort(key) {
  sort.toggle(key)
  store.sortByTab[activeTab.value] = activeSort.value
}

function focusField(fieldId) {
  if (!editingActiveTab.value) fieldMap.value?.focusField(fieldId)
}

function focusSearch() {
  toElement(searchControl.value)?.focus()
}

function clearSearch() {
  searchQuery.value = ''
  focusSearch()
}

function setVisibleSelectedIds(ids) {
  const hiddenSelectedIds = store.selectedIds.filter((id) => !visibleFieldIds.value.has(id))
  store.setSelectedIds([...hiddenSelectedIds, ...ids])
}

function askToDelete(ids) {
  deleteIds.value = [...ids]
  deleteOpen.value = true
}

function closeFieldDetails(tab, fieldId) {
  editedFieldIds[tab] = undefined
  nextTick(() => {
    if (tab === activeTab.value) document.querySelector(`[data-field-menu="${fieldId}"]`)?.focus({ preventScroll: true })
  })
}

function finishFieldSave(tab, fieldId) {
  closeFieldDetails(tab, fieldId)
  assignmentResult.value = { message: 'Изменения сохранены', failedFields: [], tab }
}
</script>

<template>
  <div class="workspace">
    <header class="topbar">
      <div class="brand"><img :src="brandIcon" alt="" /> Умный сев</div>
      <div class="topbar-detail season">
        <img :src="seasonIcon" alt="" />
        Сезон 2026
        <img :src="headerChevron" alt="" />
      </div>
      <div class="topbar-detail topbar-area">
        <img :src="areaIcon" alt="" />
        <span>100% <span class="muted">{{ formatArea(store.fields.reduce((sum, field) => sum + field.mappedArea, 0)) }} га</span></span>
      </div>
      <div class="topbar-detail account">
        <span>ООО «АгроПлюс»</span>
        <img :src="headerChevron" alt="" />
      </div>
      <span class="bell" aria-label="Уведомления">
        <img :src="bellIcon" alt="" />
        <img class="bell-dot" :src="bellDot" alt="" />
      </span>
      <img class="account-icon" :src="accountIcon" alt="Профиль" />
    </header>

    <Tabs.Root v-model="activeTab" :orientation="compactTabs ? 'horizontal' : 'vertical'">
      <aside class="sidebar" aria-label="Разделы сервиса">
        <Tabs.List class="sidebar-tabs" aria-label="Списки полей">
          <Tabs.Item v-for="tab in fieldTabs" :key="tab.value" :value="tab.value" class="sidebar-tab">
            <span class="sidebar-pin" aria-hidden="true"></span>
            {{ tab.label }}
          </Tabs.Item>
        </Tabs.List>
        <span class="sidebar-settings"><img :src="settingsIcon" alt="" /> Настройки</span>
      </aside>

      <Tabs.Panel :value="activeTab" class="fields-panel">
        <main class="field-list" aria-labelledby="page-title">
          <div class="list-heading">
            <h1 id="page-title">Список полей</h1>
            <Input.Root v-model="searchQuery" class="field-search" role="search" type="search" label="Поиск полей" @click="focusSearch">
              <img :src="searchIcon" alt="" />
              <Input.Control ref="searchControl" placeholder="Найти" autocomplete="off" @keydown.esc.prevent="clearSearch" />
              <Button.Root v-if="searchQuery" class="icon-button field-search-clear" aria-label="Очистить поиск" @click.stop="clearSearch">
                <img :src="searchClearIcon" alt="" />
              </Button.Root>
            </Input.Root>
            <div class="list-actions">
              <Button.Root v-if="!deleteInActionPanel" class="list-button button-danger"
                :disabled="!selectedCount" @click="askToDelete(store.selectedIds)">
                <img :src="deleteFieldIcon" alt="" />
                <span>Удалить<span v-if="selectedCount">({{ selectedCount }})</span></span>
              </Button.Root>
              <Button.Root class="list-button field-display" aria-label="Вид полей" disabled>
                <img :src="fieldBorderIcon" alt="" />
                <img :src="fieldChevron" alt="" />
              </Button.Root>
              <Button.Root class="list-button field-add" aria-label="Добавить поле" disabled>
                <img :src="addFieldIcon" alt="" />
                Поле
                <img :src="lightChevron" alt="" />
              </Button.Root>
            </div>
          </div>

          <Checkbox.Group :model-value="visibleSelectedIds" class="table-scroll" @update:model-value="setVisibleSelectedIds">
            <table>
              <thead>
                <tr>
                  <th scope="col" class="selection-cell">
                    <Checkbox.SelectAll class="field-checkbox" :label="searchQuery.trim() ? 'Выбрать все найденные поля' : 'Выбрать все поля'"
                      :disabled="!visibleFields.length">
                      <Checkbox.Indicator v-slot="{ isMixed }">{{ isMixed ? '−' : '✓' }}</Checkbox.Indicator>
                    </Checkbox.SelectAll>
                  </th>
                  <th v-for="column in sortColumns" :key="column.id" scope="col" class="sortable-column"
                    :aria-sort="activeSort?.key === column.id ? (activeSort.direction === 'asc' ? 'ascending' : 'descending') : undefined">
                    <Button.Root class="column-sort" @click="toggleSort(column.id)">
                      <span class="column-title" :title="column.title">{{ column.title }}</span>
                      <img v-if="activeSort?.key === column.id" :src="sortIcon" class="column-sort-icon"
                        :class="{ 'column-sort-icon-ascending': activeSort.direction === 'asc' }" alt="" />
                    </Button.Root>
                  </th>
                  <th scope="col" class="row-actions-cell" aria-label="Действия с полем"></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="field in visibleFields" :key="field.id"
                  :class="{
                    'field-selected': store.selectedIds.includes(field.id),
                    'field-hovered': hoveredFieldId === field.id,
                    'field-assignment-error': store.failedSelectedIds.includes(field.id),
                    'field-row-focusable': !editingActiveTab,
                  }"
                  @mouseenter="hoveredFieldId = field.id" @mouseleave="hoveredFieldId = undefined" @click="focusField(field.id)">
                  <td class="selection-cell">
                    <Checkbox.Root :value="field.id" class="field-checkbox" :label="field.name" @click.stop>
                      <Checkbox.Indicator>✓</Checkbox.Indicator>
                    </Checkbox.Root>
                  </td>
                  <th scope="row">
                    <Button.Root class="field-name" :disabled="editingActiveTab" :aria-label="`Показать на карте ${field.label}`"
                      @click.stop="focusField(field.id)">
                      <i class="color-dot" :style="{ backgroundColor: field.color }"></i>
                      <span class="field-name-text" :title="field.label">{{ field.label }}</span>
                    </Button.Root>
                  </th>
                  <td>{{ field.officialArea == null ? '—' : formatArea(field.officialArea) }}</td>
                  <td>{{ formatMoisture(field.soilMoisture) }}</td>
                  <td>{{ formatArea(field.mappedArea) }}</td>
                  <td class="row-actions-cell" @click.stop>
                    <Menu.Root>
                      <Menu.Activator as="button" class="icon-button field-menu-trigger" :data-field-menu="field.id"
                        :aria-label="`Действия с полем ${field.name}`">
                        <img :src="fieldMenuIcon" alt="" />
                      </Menu.Activator>
                      <Menu.Content class="field-row-menu" position-area="bottom span-left" position-try="flip-block">
                        <Menu.Item as="button" type="button" class="field-menu-item" @keydown.enter.space.stop
                          @click="editedFieldIds[activeTab] = field.id">Назначить культуру и СКВДУ id</Menu.Item>
                        <Menu.Item class="field-menu-item" disabled title="У поля доступен один контур">
                          Версия поля <img :src="fieldMenuNextIcon" alt="" />
                        </Menu.Item>
                        <Menu.Item as="button" type="button" class="field-menu-item field-menu-delete" @keydown.enter.space.stop
                          @click="askToDelete([field.id])">Удалить</Menu.Item>
                      </Menu.Content>
                    </Menu.Root>
                  </td>
                </tr>
                <tr v-if="!visibleFields.length">
                  <td colspan="6" class="empty-fields">{{ store.fields.length ? 'Поля не найдены' : 'В списке пока нет полей' }}</td>
                </tr>
              </tbody>
            </table>
          </Checkbox.Group>

          <Transition name="field-actions">
            <div v-if="selectedCount" class="action-panel" :class="{ 'action-panel-with-delete': deleteInActionPanel }"
              aria-label="Действия с выбранными полями">
              <template v-if="deleteInActionPanel">
                <Button.Root class="delete-action" @click="askToDelete(store.selectedIds)">
                  <img :src="actionDeleteIcon" alt="" />
                  Удалить
                </Button.Root>
                <span class="action-divider" aria-hidden="true"><img :src="actionDivider" alt="" /></span>
              </template>
              <Button.Root class="assign-action" @click="assignmentOpen = true">Назначить культуру</Button.Root>
              <span v-if="deleteInActionPanel" class="action-divider" aria-hidden="true"><img :src="actionDivider" alt="" /></span>
              <span class="action-selection-count" aria-live="polite">
                Выбрано полей: <span>{{ selectedCount }}</span>
              </span>
              <Button.Root class="icon-button" aria-label="Сбросить выбор" @click="store.setSelectedIds([])">
                <img :src="clearSelectionIcon" alt="" />
              </Button.Root>
            </div>
          </Transition>
        </main>
        <FieldMap v-show="!editingActiveTab" ref="fieldMap" v-model:hovered-id="hoveredFieldId" />
        <FieldDetails v-for="{ tab, field } in editedFields" v-show="tab === activeTab" :key="`${tab}-${field.id}`" :field="field"
          @close="closeFieldDetails(tab, field.id)"
          @saved="finishFieldSave(tab, field.id)" />
      </Tabs.Panel>
      <Tabs.Panel :value="deleteInActionPanel ? 'fields' : 'fields-2'" />
    </Tabs.Root>

    <CropAssignment v-model="assignmentOpen" @saved="assignmentResult = $event" />
    <AlertDialog.Root v-model="deleteOpen">
      <AlertDialog.Content class="delete-dialog" close-on-escape :scrim="false">
        <div class="delete-dialog-heading">
          <AlertDialog.Title>Удалить?</AlertDialog.Title>
          <AlertDialog.Close class="icon-button" aria-label="Закрыть окно">
            <img :src="deleteCloseIcon" alt="" />
          </AlertDialog.Close>
        </div>
        <AlertDialog.Description class="delete-description">
          Вы уверены, что хотите переместить в корзину {{ deleteIds.length }} {{ deleteIds.length === 1 ? 'поле' : 'поля' }}?
        </AlertDialog.Description>
        <div class="delete-warning">
          Тестов влажности: {{ deleteIds.length }}
          <img :src="deleteWarningIcon" alt="" />
        </div>
        <div class="delete-dialog-actions">
          <AlertDialog.Cancel class="button button-outline">
            Закрыть <img :src="lightChevron" alt="" />
          </AlertDialog.Cancel>
          <AlertDialog.Action class="list-button button-danger" @action="store.moveSelectedToTrash(deleteIds)">
            <img :src="deleteFieldIcon" alt="" />
            В корзину
            <img :src="lightChevron" alt="" />
          </AlertDialog.Action>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Root>

    <AssignmentResult :result="assignmentResult" :active-tab="activeTab" />
  </div>
</template>
