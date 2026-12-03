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
const officialAreaFactors = [1, 0.95, 1.05]

function createFields() {
  return fieldBoundaries.features.map(({ id, properties, geometry }, index) => {
    const { name, osmWayId, areaHa } = properties
    const unassigned = unassignedFields[index]
    const officialArea = Number((areaHa * officialAreaFactors[index % officialAreaFactors.length]).toFixed(3))
    const field = {
      id, name, osmWayId, boundary: geometry, officialArea, mappedArea: areaHa,
      baseColor: unassigned?.color ?? '#98A2B3',
    }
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

export function fieldAssignments(field) {
  return field.assignment ? [field.assignment, ...(field.cropHistory ?? [])] : []
}

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function getAssignmentError({ cropId, plantingDate, harvestDate }, history = []) {
  const start = plantingDate || harvestDate
  const end = harvestDate || plantingDate
  if (!isCalendarDate(start) || !isCalendarDate(end)) return 'dates'
  if (end < start) return 'order'
  if (history.some((row) => start <= (row.harvestDate || row.plantingDate) &&
    (row.plantingDate || row.harvestDate) <= end)) return 'overlap'
  return crops.some(({ id }) => id === cropId) ? null : 'crop'
}

function setFieldAssignments(field, [assignment = null, ...history]) {
  field.assignment = assignment
  field.cropHistory = history
  field.color = crops.find(({ id }) => id === assignment?.cropId)?.color ?? field.baseColor
}

export const useFieldsStore = defineStore('fields', {
  state: () => ({
    activeTab: 'fields',
    searchQueryByTab: { fields: '', 'fields-2': '' },
    sortByTab: { fields: { key: 'label', direction: 'desc' }, 'fields-2': { key: 'label', direction: 'desc' } },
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
    moveSelectedToTrash(fieldIds = this.selectedIds) {
      if (!fieldIds.length) return

      const selectedIds = new Set(fieldIds)
      this.trashedFields.push(...this.fields.filter(({ id }) => selectedIds.has(id)))
      this.fields = this.fields.filter(({ id }) => !selectedIds.has(id))
      for (const tab of Object.keys(this.selectedIdsByTab)) {
        this.setSelectedIds(this.selectedIdsByTab[tab].filter((id) => !selectedIds.has(id)), tab)
      }
    },
    saveFieldDetails(fieldId, { assignments, hardwareId }) {
      const field = this.fields.find(({ id }) => id === fieldId)
      if (!field || assignments.some((row, index) => getAssignmentError(row, assignments.slice(0, index)))) return false

      const nextHardwareId = hardwareId.trim()
      setFieldAssignments(field, assignments.map((row) => ({ ...row })))
      field.hardwareId = nextHardwareId
      return true
    },
    assignCrop(fieldIds, { cropId, plantingDate, harvestDate }, tab = this.activeTab) {
      const assignment = { cropId, plantingDate, harvestDate }
      const failedFields = []
      const assignedIds = new Set()
      if (!harvestDate || getAssignmentError(assignment)) {
        return { assignedCount: 0, failedFields }
      }

      const fields = this.fields.filter((field) => fieldIds.includes(field.id))
      for (const field of fields) {
        const history = fieldAssignments(field)
        if (getAssignmentError(assignment, history)) {
          failedFields.push(field)
          continue
        }

        setFieldAssignments(field, [{ ...assignment }, ...history])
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

export function formatFieldLabel(field) {
  const crop = crops.find(({ id }) => id === field.assignment?.cropId)
  return `${crop?.name ?? 'Без культуры'}, ${field.name}`
}
