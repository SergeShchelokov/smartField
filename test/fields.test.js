import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia } from 'pinia'
import { crops, fieldAssignments, formatFieldLabel, getAssignmentError, useFieldsStore } from '../src/stores/fields.js'

test('maps all 23 fields to real OpenStreetMap polygons', () => {
  const { fields } = useFieldsStore(createPinia())
  assert.equal(fields.length, 23)
  assert.equal(new Set(fields.map(({ osmWayId }) => osmWayId)).size, fields.length)
  for (const field of fields) {
    assert.ok(field.osmWayId > 0)
    assert.ok(field.mappedArea > 0)
    assert.equal(field.boundary.type, 'Polygon')
    const [ring] = field.boundary.coordinates
    assert.ok(ring.length >= 4)
    assert.deepEqual(ring[0], ring.at(-1))
    assert.ok(ring.every(([lon, lat]) => lon > 39 && lon < 40 && lat > 45 && lat < 46))
  }
})

test('gives every field an official area equal to the mapped area or adjusted by five percent', () => {
  const { fields } = useFieldsStore(createPinia())
  const percentages = fields.map(({ officialArea, mappedArea }) => Number((100 * officialArea / mappedArea).toFixed(6)))
  assert.deepEqual([...new Set(percentages)].sort((a, b) => a - b), [95, 100, 105])
})

test('assigns a crop and clears the selection in the tab that started the save', () => {
  const store = useFieldsStore(createPinia())
  const tab = store.activeTab
  const fields = store.fields.filter(({ assignment }) => !assignment)
  const fieldIds = fields.map(({ id }) => id)
  assert.equal(formatFieldLabel(fields[0]), 'Без культуры, Поле № 17 — Северное')
  store.selectedIdsByTab[tab] = fieldIds
  store.activeTab = 'fields-2'
  store.selectedIdsByTab[store.activeTab] = [17]
  const harvestDate = '2026-09-01'
  const result = store.assignCrop(fieldIds, { cropId: 'fallow', plantingDate: '', harvestDate }, tab)

  assert.deepEqual(result, { assignedCount: 3, failedFields: [] })
  assert.deepEqual(store.selectedIdsByTab[tab], [])
  assert.deepEqual(store.selectedIds, [17])
  for (const field of fields) {
    assert.deepEqual(field.assignment, { cropId: 'fallow', plantingDate: '', harvestDate })
    assert.equal(field.color, crops.find(({ id }) => id === 'fallow').color)
    assert.equal(formatFieldLabel(field), `Пар, ${field.name}`)
  }
})

test('requires a harvest date and preserves unselected fields', () => {
  const store = useFieldsStore(createPinia())
  const wheat = { cropId: 'wheat', plantingDate: '', harvestDate: '' }
  assert.equal(store.assignCrop([17], wheat).assignedCount, 0)
  assert.equal(store.assignCrop([17], { ...wheat, plantingDate: '2026-09-02', harvestDate: '2026-09-01' }).assignedCount, 0)
  assert.equal(store.fields[0].assignment, null)
  assert.equal(store.assignCrop([17], { ...wheat, harvestDate: '2026-09-01' }).assignedCount, 1)
  assert.equal(store.fields[1].assignment, null)
})

test('reports ten overlapping assignments out of the 23 fields in the first tab', () => {
  const store = useFieldsStore(createPinia())
  assert.equal(store.fields.length, 23)
  assert.equal(new Set(store.fields.map(({ name }) => name)).size, 23)

  const fields = store.fields
  const before = fields.map(({ assignment, color }) => ({ assignment, color }))
  store.selectedIdsByTab[store.activeTab] = fields.map(({ id }) => id)
  const assignment = { cropId: 'sunflower', plantingDate: '', harvestDate: '2026-12-15' }
  const result = store.assignCrop(store.selectedIds, assignment)

  assert.equal(result.assignedCount, 13)
  assert.equal(result.failedFields.length, 10)
  const failedIds = result.failedFields.map(({ id }) => id)
  assert.deepEqual(store.selectedIds, failedIds)
  assert.deepEqual(store.failedSelectedIds, failedIds)
  for (const [index, field] of fields.entries()) {
    if (result.failedFields.includes(field)) {
      assert.deepEqual({ assignment: field.assignment, color: field.color }, before[index])
    } else {
      assert.deepEqual(field.assignment, assignment)
      assert.equal(field.color, '#E9C642')
    }
  }

  store.activeTab = 'fields-2'
  store.setSelectedIds([failedIds[0]])
  assert.deepEqual(store.failedSelectedIds, [])
  store.activeTab = 'fields'
  assert.deepEqual(store.failedSelectedIds, failedIds)
  store.setSelectedIds(failedIds.slice(1))
  store.setSelectedIds(failedIds)
  assert.deepEqual(store.failedSelectedIds, failedIds.slice(1))

  const retry = store.assignCrop(store.selectedIds, { ...assignment, harvestDate: '2027-01-15' })
  assert.equal(retry.assignedCount, 10)
  assert.deepEqual(retry.failedFields, [])
  assert.deepEqual(store.selectedIds, [])
  assert.deepEqual(store.failedSelectedIds, [])
})

test('moves selected fields to the trash and removes them from both selections', () => {
  const store = useFieldsStore(createPinia())
  const selectedField = store.fields[1]
  store.selectedIdsByTab[store.activeTab] = [selectedField.id]
  store.selectedIdsByTab['fields-2'] = [selectedField.id, 36]

  store.moveSelectedToTrash()
  store.moveSelectedToTrash()

  assert.deepEqual(store.trashedFields, [selectedField])
  assert.equal(store.fields.length, 22)
  assert.equal(store.fields.some(({ id }) => id === selectedField.id), false)
  assert.deepEqual(store.selectedIds, [])
  store.activeTab = 'fields-2'
  assert.deepEqual(store.selectedIds, [36])
})

test('validates date order, calendar dates and overlap with a crop history', () => {
  const previous = { cropId: 'wheat', plantingDate: '2025-09-20', harvestDate: '2026-07-20' }
  const record = { cropId: 'barley', plantingDate: '2026-07-21', harvestDate: '' }
  assert.equal(getAssignmentError(record, [previous]), null)
  assert.equal(getAssignmentError({ ...record, plantingDate: '2026-07-20' }, [previous]), 'overlap')
  assert.equal(getAssignmentError({ ...record, harvestDate: '2026-07-20' }), 'order')
  assert.equal(getAssignmentError({ ...record, plantingDate: '2026-02-29' }), 'dates')
  assert.equal(getAssignmentError({ ...record, cropId: 'missing' }), 'crop')
})

test('saves settings and crop rows only on the named field and checks its history in bulk', () => {
  const store = useFieldsStore(createPinia())
  const [field, other] = store.fields
  const baseColor = field.color
  const wheat = { cropId: 'wheat', plantingDate: '2026-03-01', harvestDate: '2026-08-01' }
  const barley = { cropId: 'barley', plantingDate: '2025-04-01', harvestDate: '' }
  store.setSelectedIds([other.id])
  assert.equal(store.saveFieldDetails(field.id, { hardwareId: '  Восход апр-12, 12м ', assignments: [wheat, barley] }), true)
  assert.deepEqual(fieldAssignments(field), [wheat, barley])
  assert.equal(field.hardwareId, 'Восход апр-12, 12м')
  assert.equal(field.color, crops[0].color)
  assert.equal(other.assignment, null)
  assert.deepEqual(store.selectedIds, [other.id])

  assert.equal(store.saveFieldDetails(field.id, { hardwareId: 'changed', assignments: [wheat, wheat] }), false)
  assert.equal(field.hardwareId, 'Восход апр-12, 12м')
  assert.deepEqual(fieldAssignments(field), [wheat, barley])
  const result = store.assignCrop([field.id], { ...barley, plantingDate: '', harvestDate: '2025-04-01' })
  assert.deepEqual(result, { assignedCount: 0, failedFields: [field] })

  assert.equal(store.saveFieldDetails(field.id, { hardwareId: '', assignments: [] }), true)
  assert.equal(field.assignment, null)
  assert.equal(field.color, baseColor)
  assert.equal(field.hardwareId, '')
})
