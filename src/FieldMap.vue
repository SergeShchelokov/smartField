<script setup>
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watchEffect } from 'vue'
import { usePrefersReducedMotion, useResizeObserver } from '@vuetify/v0'
import { Button } from '@vuetify/v0/components'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { formatArea, formatFieldLabel, useFieldsStore } from './stores/fields.js'
import layersIcon from './assets/map-layers.svg'
import zoomInIcon from './assets/zoom-in.svg'
import zoomOutIcon from './assets/zoom-out.svg'

const hoveredId = defineModel('hoveredId', { type: Number })
const store = useFieldsStore()
const container = useTemplateRef('mapCanvas')
const { matches: prefersReducedMotion } = usePrefersReducedMotion()
const ready = shallowRef(false)
const tilesUnavailable = shallowRef(false)
const regionCenter = [45.18, 39.28]
const polygons = new Map()
let map
let fieldLayer

function resetView() {
  if (!map || !container.value?.clientWidth || !container.value.clientHeight) return

  map.invalidateSize({ pan: false })
  const bounds = fieldLayer.getBounds()
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16, animate: false })
  else map.setView(regionCenter, 13, { animate: false })
  ready.value = true
}

function focusField(fieldId) {
  const polygon = polygons.get(fieldId)?.polygon
  if (!map || !polygon || !container.value?.clientWidth || !container.value.clientHeight) return

  if (!ready.value) resetView()
  map.flyToBounds(polygon.getBounds(), { padding: [40, 40], maxZoom: 16, duration: 0.65, animate: !prefersReducedMotion.value })
}

defineExpose({ focusField })

useResizeObserver(container, ([entry]) => {
  if (!map || !entry.contentRect.width || !entry.contentRect.height) return

  if (ready.value) map.invalidateSize()
  else resetView()
})

onMounted(() => {
  map = L.map(container.value, { zoomControl: false })
  fieldLayer = L.featureGroup().addTo(map)
  let tilesLoaded = 0
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).on({
    loading: () => { tilesLoaded = 0 },
    tileload: () => { tilesLoaded++ },
    load: () => { tilesUnavailable.value = tilesLoaded === 0 },
  }).addTo(map)

  for (const field of store.fields) {
    const label = document.createElement('span')
    const name = document.createElement('span')
    const area = document.createElement('span')
    area.textContent = `${formatArea(field.mappedArea)} га`
    label.append(name, area)

    const polygon = L.GeoJSON.geometryToLayer(field.boundary).addTo(fieldLayer)
    polygon.on({
      mouseover: () => { hoveredId.value = field.id },
      mouseout: () => {
        if (hoveredId.value === field.id) hoveredId.value = undefined
      },
    })
    polygon.bindTooltip(label, { direction: 'center', className: 'field-label' })
    polygons.set(field.id, { polygon, name })
  }
  resetView()

  watchEffect(() => {
    for (const [id, { polygon, name }] of polygons) {
      const field = store.fields.find((field) => field.id === id)
      if (!field) {
        fieldLayer.removeLayer(polygon)
        polygons.delete(id)
        continue
      }

      const label = formatFieldLabel(field)
      if (name.textContent !== label) name.textContent = label
      const selected = store.selectedIds.includes(id)
      const hovered = hoveredId.value === id
      polygon.setStyle({
        color: selected ? '#39f31a' : hovered ? '#101828' : field.color,
        weight: selected ? 3 : 2,
        fillColor: field.color,
        fillOpacity: 0.66,
      })
      if (ready.value) {
        if (hovered || (selected && store.selectedIds.length === 1)) polygon.openTooltip()
        else polygon.closeTooltip()
      }
    }
  })
})

onBeforeUnmount(() => map?.remove())
</script>

<template>
  <section class="field-map" aria-label="Карта полей">
    <div ref="mapCanvas" class="map-canvas"></div>
    <Button.Root class="map-button map-reset" aria-label="Показать все поля" title="Показать все поля" @click="resetView">
      <img :src="layersIcon" alt="" />
    </Button.Root>
    <div class="map-zoom">
      <Button.Root class="map-button" aria-label="Приблизить карту" :disabled="!ready" @click="map.zoomIn()">
        <img :src="zoomInIcon" alt="" />
      </Button.Root>
      <Button.Root class="map-button" aria-label="Отдалить карту" :disabled="!ready" @click="map.zoomOut()">
        <img :src="zoomOutIcon" alt="" />
      </Button.Root>
    </div>
    <p v-if="tilesUnavailable" class="map-status" role="status">Подложка OpenStreetMap временно недоступна</p>
  </section>
</template>
