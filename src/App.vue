<script setup>
import { shallowRef, toRef } from 'vue'
import { useDelay, useMediaQuery } from '@vuetify/v0'
import { AlertDialog, Button, Checkbox, Snackbar, Tabs } from '@vuetify/v0/components'
import CropAssignment from './CropAssignment.vue'
import FieldMap from './FieldMap.vue'
import { formatArea, useFieldsStore } from './stores/fields.js'
import brandIcon from './assets/brand.svg'
import settingsIcon from './assets/settings.svg'
import seasonIcon from './assets/season.svg'
import areaIcon from './assets/area.svg'
import accountIcon from './assets/account.svg'
import bellIcon from './assets/bell.svg'
import bellDot from './assets/bell-dot.svg'
import headerChevron from './assets/header-chevron.svg'
import clearSelectionIcon from './assets/clear-selection.svg'
import successIcon from './assets/success.svg'
import fieldBorderIcon from './assets/field-border.svg'
import fieldChevron from './assets/field-chevron.svg'
import addFieldIcon from './assets/field-add.svg'
import lightChevron from './assets/field-add-chevron.svg'
import deleteFieldIcon from './assets/delete-field.svg'
import actionDeleteIcon from './assets/action-delete.svg'
import actionDivider from './assets/action-divider.svg'
import deleteCloseIcon from './assets/drawer-close.svg'
import deleteWarningIcon from './assets/delete-warning.svg'

const store = useFieldsStore()
const fieldTabs = [
  { value: 'fields', label: 'Список полей' },
  { value: 'fields-2', label: 'Список полей 2' },
]
const activeTab = toRef(store, 'activeTab')
const compactTabs = useMediaQuery('(max-width: 900px)')
const deleteInActionPanel = toRef(() => activeTab.value === 'fields-2')
const selectedCount = toRef(() => store.selectedIds.length)
const hoveredFieldId = shallowRef()
const assignmentOpen = shallowRef(false)
const deleteOpen = shallowRef(false)
const savedCount = shallowRef(0)
const formatMoisture = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 }).format
const toastDelay = useDelay(() => { savedCount.value = 0 }, { openDelay: 8000 })

function showSuccess(count) {
  savedCount.value = count
  toastDelay.start(true)
}

function dismissSuccess() {
  toastDelay.stop()
  savedCount.value = 0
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
            <div class="list-actions">
              <Button.Root v-if="!deleteInActionPanel" class="list-button button-danger"
                :disabled="!selectedCount" @click="deleteOpen = true">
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

          <Checkbox.Group v-model="store.selectedIdsByTab[activeTab]" class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col" class="selection-cell">
                    <Checkbox.SelectAll class="field-checkbox" label="Выбрать все поля" :disabled="!store.fields.length">
                      <Checkbox.Indicator v-slot="{ isMixed }">{{ isMixed ? '−' : '✓' }}</Checkbox.Indicator>
                    </Checkbox.SelectAll>
                  </th>
                  <th scope="col">Название объекта</th>
                  <th scope="col">Официальная, га</th>
                  <th scope="col">Пенетрометры</th>
                  <th scope="col">Расчётная, га</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="field in store.fields" :key="field.id"
                  :class="{ 'field-selected': store.selectedIds.includes(field.id), 'field-hovered': hoveredFieldId === field.id }"
                  @mouseenter="hoveredFieldId = field.id" @mouseleave="hoveredFieldId = undefined">
                  <td class="selection-cell">
                    <Checkbox.Root :value="field.id" class="field-checkbox" :label="field.name">
                      <Checkbox.Indicator>✓</Checkbox.Indicator>
                    </Checkbox.Root>
                  </td>
                  <th scope="row">
                    <span class="field-name">
                      <i class="color-dot" :style="{ backgroundColor: field.color }"></i>
                      {{ field.name }}
                    </span>
                  </th>
                  <td>{{ formatArea(field.officialArea) }}</td>
                  <td>{{ formatMoisture(field.soilMoisture) }}</td>
                  <td>{{ formatArea(field.mappedArea) }}</td>
                </tr>
                <tr v-if="!store.fields.length">
                  <td colspan="5" class="empty-fields">В списке пока нет полей</td>
                </tr>
              </tbody>
            </table>
          </Checkbox.Group>

          <Transition>
            <div v-if="selectedCount" class="action-panel" :class="{ 'action-panel-with-delete': deleteInActionPanel }"
              aria-label="Действия с выбранными полями">
              <template v-if="deleteInActionPanel">
                <Button.Root class="delete-action" @click="deleteOpen = true">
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
              <Button.Root class="icon-button" aria-label="Сбросить выбор" @click="store.selectedIdsByTab[activeTab] = []">
                <img :src="clearSelectionIcon" alt="" />
              </Button.Root>
            </div>
          </Transition>
        </main>
        <FieldMap v-model:hovered-id="hoveredFieldId" />
      </Tabs.Panel>
      <Tabs.Panel :value="deleteInActionPanel ? 'fields' : 'fields-2'" />
    </Tabs.Root>

    <CropAssignment v-model="assignmentOpen" @saved="showSuccess" />
    <AlertDialog.Root v-model="deleteOpen">
      <AlertDialog.Content class="delete-dialog" close-on-escape :scrim="false">
        <div class="delete-dialog-heading">
          <AlertDialog.Title>Удалить?</AlertDialog.Title>
          <AlertDialog.Close class="icon-button" aria-label="Закрыть окно">
            <img :src="deleteCloseIcon" alt="" />
          </AlertDialog.Close>
        </div>
        <AlertDialog.Description class="delete-description">
          Вы уверены, что хотите переместить в корзину {{ selectedCount }} {{ selectedCount === 1 ? 'поле' : 'поля' }}?
        </AlertDialog.Description>
        <div class="delete-warning">
          Тестов влажности: {{ selectedCount }}
          <img :src="deleteWarningIcon" alt="" />
        </div>
        <div class="delete-dialog-actions">
          <AlertDialog.Cancel class="button button-outline">
            Закрыть <img :src="lightChevron" alt="" />
          </AlertDialog.Cancel>
          <AlertDialog.Action class="list-button button-danger" @action="store.moveSelectedToTrash()">
            <img :src="deleteFieldIcon" alt="" />
            В корзину
            <img :src="lightChevron" alt="" />
          </AlertDialog.Action>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Root>

    <Transition>
      <Snackbar.Root v-if="savedCount" class="success-toast" @dismiss="dismissSuccess"
        @mouseenter="toastDelay.pause()" @mouseleave="toastDelay.resume()">
        <img :src="successIcon" alt="" />
        <Snackbar.Content>Культура назначена на {{ savedCount }} {{ savedCount === 1 ? 'поле' : 'поля' }}</Snackbar.Content>
        <Snackbar.Close class="toast-close" aria-label="Закрыть уведомление">Закрыть</Snackbar.Close>
      </Snackbar.Root>
    </Transition>
  </div>
</template>
