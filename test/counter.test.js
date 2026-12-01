import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia } from 'pinia'
import { useCounterStore } from '../src/stores/counter.js'

test('the counter starts at zero and increases by one', () => {
  const counter = useCounterStore(createPinia())

  assert.equal(counter.count, 0)
  counter.increment()
  assert.equal(counter.count, 1)
})
