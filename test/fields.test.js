import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia } from 'pinia'
import { crops, useFieldsStore } from '../src/stores/fields.js'

test('assigns one crop and its color to all selected fields', () => {
  const store = useFieldsStore(createPinia())
  store.selectedIds = store.fields.map(({ id }) => id)
  const harvestDate = '2026-09-01'
  const count = store.assignCrop(store.selectedIds, { cropId: 'fallow', plantingDate: '', harvestDate })

  assert.equal(count, 3)
  assert.deepEqual(store.selectedIds, [])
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

test('moves only the selected fields to the trash and clears their selection', () => {
  const store = useFieldsStore(createPinia())
  const selectedField = store.fields[1]
  store.selectedIds = [selectedField.id]

  store.moveSelectedToTrash()
  store.moveSelectedToTrash()

  assert.deepEqual(store.trashedFields, [selectedField])
  assert.deepEqual(store.fields.map(({ id }) => id), [17, 36])
  assert.deepEqual(store.selectedIds, [])
})
