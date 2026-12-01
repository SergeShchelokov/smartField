<script setup>
import { Button } from '@vuetify/v0/components'
import { useCounterStore } from './stores/counter.js'

const counter = useCounterStore()
</script>

<template>
  <main>
    <h1>Smartfields</h1>
    <section aria-labelledby="counter-title">
      <h2 id="counter-title">Счётчик</h2>
      <output aria-labelledby="counter-title">{{ counter.count }}</output>
      <Button.Root @click="counter.increment()">Увеличить на 1</Button.Root>
    </section>
  </main>
</template>

<style>
body {
  margin: 0;
  background: #f5f7f0;
  color: #183a2d;
  font-family: Inter, system-ui, sans-serif;
}

main {
  max-width: 32rem;
  margin: 12vh auto;
  padding: 0 1.25rem;
}

h1 { font-size: clamp(2.5rem, 8vw, 4rem); }
h2 { margin: 0; font-size: 1.125rem; }

section {
  padding: 2rem;
  border: 1px solid #c6d3c4;
  border-radius: 1rem;
  background: white;
}

output { display: block; margin: 0.5rem 0 1.5rem; font-size: 3rem; }

button {
  padding: 0.75rem 1.25rem;
  border: 0;
  border-radius: 0.5rem;
  background: #24573d;
  color: white;
  font: inherit;
  cursor: pointer;
}

button:hover { background: #183a2d; }
button:focus-visible { outline: 3px solid #24573d; outline-offset: 3px; }
</style>
