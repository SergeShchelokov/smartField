import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia } from 'pinia'
import { crops, useFieldsStore } from '../src/stores/fields.js'

test('assigns a crop and clears the selection in the tab that started the save', () => {
  const store = useFieldsStore(createPinia())
  const tab = store.activeTab
  const fieldIds = store.fields.map(({ id }) => id)
  store.selectedIdsByTab[tab] = fieldIds
  store.activeTab = 'fields-2'
  store.selectedIdsByTab[store.activeTab] = [17]
  const harvestDate = '2026-09-01'
  const count = store.assignCrop(fieldIds, { cropId: 'fallow', plantingDate: '', harvestDate }, tab)

  assert.equal(count, 3)
  assert.deepEqual(store.selectedIdsByTab[tab], [])
  assert.deepEqual(store.selectedIds, [17])
  for (const field of store.fields) {
    assert.deepEqual(field.assignment, { cropId: 'fallow', plantingDate: '', harvestDate })
    assert.equal(field.color, crops.find(({ id }) => id === 'fallow').color)
  }
})

test('requires a harvest date and preserves unselected fields', () => {
  const store = useFieldsStore(createPinia())
  const wheat = { cropId: 'wheat', plantingDate: '', harvestDate: '' }
  assert.equal(store.assignCrop([17], wheat), 0)
  assert.equal(store.assignCrop([17], { ...wheat, plantingDate: '2026-09-02', harvestDate: '2026-09-01' }), 0)
  assert.equal(store.fields[0].assignment, null)
  assert.equal(store.assignCrop([17], { ...wheat, harvestDate: '2026-09-01' }), 1)
  assert.equal(store.fields[1].assignment, null)
})

test('moves selected fields to the trash and removes them from both selections', () => {
  const store = useFieldsStore(createPinia())
  const selectedField = store.fields[1]
  store.selectedIdsByTab[store.activeTab] = [selectedField.id]
  store.selectedIdsByTab['fields-2'] = [selectedField.id, 36]

  store.moveSelectedToTrash()
  store.moveSelectedToTrash()

  assert.deepEqual(store.trashedFields, [selectedField])
  assert.deepEqual(store.fields.map(({ id }) => id), [17, 36])
  assert.deepEqual(store.selectedIds, [])
  store.activeTab = 'fields-2'
  assert.deepEqual(store.selectedIds, [36])
})
