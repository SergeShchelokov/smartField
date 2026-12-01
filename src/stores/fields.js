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

export const useFieldsStore = defineStore('fields', {
  state: () => ({
    activeTab: 'fields',
    selectedIdsByTab: { fields: [], 'fields-2': [] },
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
    ],
  }),
  getters: {
    selectedIds: ({ activeTab, selectedIdsByTab }) => selectedIdsByTab[activeTab],
  },
  actions: {
    moveSelectedToTrash() {
      if (!this.selectedIds.length) return

      const selectedIds = new Set(this.selectedIds)
      this.trashedFields.push(...this.fields.filter(({ id }) => selectedIds.has(id)))
      this.fields = this.fields.filter(({ id }) => !selectedIds.has(id))
      for (const tab of Object.keys(this.selectedIdsByTab)) {
        this.selectedIdsByTab[tab] = this.selectedIdsByTab[tab].filter((id) => !selectedIds.has(id))
      }
    },
    assignCrop(fieldIds, { cropId, plantingDate, harvestDate }, tab = this.activeTab) {
      const crop = crops.find(({ id }) => id === cropId)
      if (!crop || !harvestDate || (plantingDate && harvestDate < plantingDate)) return 0

      const fields = this.fields.filter(({ id }) => fieldIds.includes(id))
      for (const field of fields) {
        field.assignment = { cropId, plantingDate, harvestDate }
        field.color = crop.color
      }
      this.selectedIdsByTab[tab] = this.selectedIdsByTab[tab].filter((id) => !fieldIds.includes(id))
      return fields.length
    },
  },
})

export function formatArea(value) {
  return value.toLocaleString('ru-RU', { minimumFractionDigits: 1 })
}
