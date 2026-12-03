import { defineStore } from 'pinia'

export const crops = [
  { id: 'wheat', name: 'Пшеница озимая', color: '#D9A536' },
  { id: 'barley', name: 'Ячмень яровой', color: '#8CB845' },
  { id: 'corn', name: 'Кукуруза', color: '#E28732' },
  { id: 'sunflower', name: 'Подсолнечник', color: '#E9C642' },
  { id: 'rapeseed', name: 'Рапс', color: '#A388D4' },
  { id: 'soy', name: 'Соя', color: '#46AD8B' },
  { id: 'peas', name: 'Горох', color: '#539ECF' },
  { id: 'oats', name: 'Овёс', color: '#CF7860' },
  { id: 'rye', name: 'Рожь озимая', color: '#678778' },
  { id: 'buckwheat', name: 'Гречиха', color: '#CD6597' },
  { id: 'fallow', name: 'Пар', color: '#A29383' },
]

const fieldNames = [
  'Долинное', 'Лесополоса', 'Восточное', 'Степное', 'За фермой',
  'Подгорное', 'Берёзовое', 'У канала', 'Южное', 'Овражное',
  'Садовое', 'Высокое', 'Западное', 'Речное', 'Луговое',
  'За дорогой', 'Ключевое', 'Каменка', 'Новое', 'Дальнее',
]

function createAdditionalFields() {
  return fieldNames.map((name, index) => {
    const id = 41 + index
    const crop = crops[index % 5]
    const year = index < 10 ? '2026' : '2025'
    const area = 64 + (index * 23) % 102

    return {
      id, name: `Поле № ${id} — ${name}`,
      officialArea: area + 0.4, soilMoisture: (183 + (index * 13) % 116) / 1000, mappedArea: area - 1.2,
      color: crop.color,
      assignment: { cropId: crop.id, plantingDate: `${year}-04-15`, harvestDate: `${year}-12-31` },
    }
  })
}

export const useFieldsStore = defineStore('fields', {
  state: () => ({
    activeTab: 'fields',
    selectedIdsByTab: { fields: [], 'fields-2': [] },
    failedAssignmentIdsByTab: { fields: [], 'fields-2': [] },
    trashedFields: [],
    fields: [
      {
        id: 17, name: 'Поле № 17 — Северное',
        officialArea: 126.4, soilMoisture: 0.241, mappedArea: 124.8, color: '#53B1FD', assignment: null,
        boundary: [[-290, 518], [-300, 670], [-339, 667], [-337, 622], [-362, 598], [-362, 498]],
      },
      {
        id: 24, name: 'Поле № 24 — Балка',
        officialArea: 97.2, soilMoisture: 0.186, mappedArea: 95.6, color: '#F04438', assignment: null,
        boundary: [[-371, 541], [-372, 600], [-345, 628], [-346, 706], [-415, 687], [-409, 539]],
      },
      {
        id: 36, name: 'Поле № 36 — Приозёрное',
        officialArea: 111.8, soilMoisture: 0.279, mappedArea: 109.4, color: '#79B279', assignment: null,
        boundary: [[-369, 493], [-371, 534], [-416, 533], [-445, 560], [-534, 563], [-520, 491]],
      },
      ...createAdditionalFields(),
    ],
  }),
  getters: {
    selectedIds: ({ activeTab, selectedIdsByTab }) => selectedIdsByTab[activeTab],
    failedSelectedIds: ({ activeTab, failedAssignmentIdsByTab }) => failedAssignmentIdsByTab[activeTab],
  },
  actions: {
    setSelectedIds(ids, tab = this.activeTab) {
      this.selectedIdsByTab[tab] = ids
      this.failedAssignmentIdsByTab[tab] = this.failedAssignmentIdsByTab[tab].filter((id) => ids.includes(id))
    },
    moveSelectedToTrash() {
      if (!this.selectedIds.length) return

      const selectedIds = new Set(this.selectedIds)
      this.trashedFields.push(...this.fields.filter(({ id }) => selectedIds.has(id)))
      this.fields = this.fields.filter(({ id }) => !selectedIds.has(id))
      for (const tab of Object.keys(this.selectedIdsByTab)) {
        this.setSelectedIds(this.selectedIdsByTab[tab].filter((id) => !selectedIds.has(id)), tab)
      }
    },
    assignCrop(fieldIds, { cropId, plantingDate, harvestDate }, tab = this.activeTab) {
      const crop = crops.find(({ id }) => id === cropId)
      const failedFields = []
      const assignedIds = new Set()
      if (!crop || !harvestDate || (plantingDate && harvestDate < plantingDate)) {
        return { assignedCount: 0, failedFields }
      }

      const fields = this.fields.filter((field) => fieldIds.includes(field.id))
      for (const field of fields) {
        const previous = field.assignment
        if (previous &&
          (plantingDate || harvestDate) <= previous.harvestDate &&
          (previous.plantingDate || previous.harvestDate) <= harvestDate) {
          failedFields.push(field)
          continue
        }

        field.assignment = { cropId, plantingDate, harvestDate }
        field.color = crop.color
        assignedIds.add(field.id)
      }
      const remainingIds = this.selectedIdsByTab[tab].filter((id) => !assignedIds.has(id))
      this.selectedIdsByTab[tab] = remainingIds
      this.failedAssignmentIdsByTab[tab] = failedFields.map(({ id }) => id).filter((id) => remainingIds.includes(id))
      return { assignedCount: assignedIds.size, failedFields }
    },
  },
})

export function formatArea(value) {
  return value.toLocaleString('ru-RU', { minimumFractionDigits: 1 })
}
