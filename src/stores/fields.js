import { defineStore } from 'pinia'
import fieldBoundaries from '../data/field-boundaries.json' with { type: 'json' }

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

const unassignedFields = [
  { soilMoisture: 0.241, color: '#53B1FD' },
  { soilMoisture: 0.186, color: '#F04438' },
  { soilMoisture: 0.279, color: '#79B279' },
]

function createFields() {
  return fieldBoundaries.features.map(({ id, properties, geometry }, index) => {
    const { name, osmWayId, areaHa } = properties
    const field = { id, name, osmWayId, boundary: geometry, officialArea: null, mappedArea: areaHa }
    const unassigned = unassignedFields[index]
    if (unassigned) return { ...field, ...unassigned, assignment: null }

    const seed = index - unassignedFields.length
    const crop = crops[seed % 5]
    const year = seed < 10 ? '2026' : '2025'

    return {
      ...field,
      soilMoisture: (183 + (seed * 13) % 116) / 1000,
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
    fields: createFields(),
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
