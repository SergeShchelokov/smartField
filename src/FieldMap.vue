<script setup>
import { onBeforeUnmount, onMounted, useTemplateRef, watchEffect } from 'vue'
import { useResizeObserver } from '@vuetify/v0'
import { Button } from '@vuetify/v0/components'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { formatArea, useFieldsStore } from './stores/fields.js'
import satellite from './assets/satellite.png'
import layersIcon from './assets/map-layers.svg'
import zoomInIcon from './assets/zoom-in.svg'
import zoomOutIcon from './assets/zoom-out.svg'

const hoveredId = defineModel('hoveredId', { type: Number })
const store = useFieldsStore()
const container = useTemplateRef('mapCanvas')
const imageBounds = [[-858, 0], [0, 928]]
const polygons = new Map()
let map

function resetView() {
  map.invalidateSize({ pan: false })
  const zoom = map.getBoundsZoom(imageBounds, true)
  map.setMinZoom(zoom)
  map.setView([-425, 586], zoom, { animate: false })
}

useResizeObserver(container, ([entry]) => {
  if (!map || !entry.contentRect.width || !entry.contentRect.height) return

  const size = map.getSize()
  if (size.x && size.y) map.invalidateSize()
  else resetView()
})

onMounted(() => {
  map = L.map(container.value, {
    crs: L.CRS.Simple,
    maxBounds: imageBounds,
    maxBoundsViscosity: 1,
    maxZoom: 3,
    zoomSnap: 0.1,
    zoomDelta: 0.5,
    zoomControl: false,
    attributionControl: false,
  })
  resetView()
  L.imageOverlay(satellite, imageBounds, { alt: 'Спутниковая подложка' }).addTo(map)

  for (const field of store.fields.filter(({ boundary }) => boundary)) {
    const label = document.createElement('span')
    const name = document.createElement('span')
    const area = document.createElement('span')
    name.textContent = field.name
    area.textContent = `${formatArea(field.mappedArea)} га`
    label.append(name, area)

    const polygon = L.polygon(field.boundary).addTo(map)
    polygon.on({
      mouseover: () => { hoveredId.value = field.id },
      mouseout: () => {
        if (hoveredId.value === field.id) hoveredId.value = undefined
      },
    })
    polygon.bindTooltip(label, { permanent: true, direction: 'center', className: 'field-label' })
    polygons.set(field.id, polygon)
  }

  watchEffect(() => {
    for (const [id, polygon] of polygons) {
      const field = store.fields.find((field) => field.id === id)
      if (!field) {
        polygon.remove()
        polygons.delete(id)
        continue
      }

      const selected = store.selectedIds.includes(id)
      const hovered = hoveredId.value === id
      polygon.setStyle({
        color: selected ? '#39f31a' : hovered ? '#101828' : field.color,
        weight: selected ? 3 : 2,
        fillColor: field.color,
        fillOpacity: 0.66,
      })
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
      <Button.Root class="map-button" aria-label="Приблизить карту" @click="map.zoomIn()">
        <img :src="zoomInIcon" alt="" />
      </Button.Root>
      <Button.Root class="map-button" aria-label="Отдалить карту" @click="map.zoomOut()">
        <img :src="zoomOutIcon" alt="" />
      </Button.Root>
    </div>
    <span class="map-credit">Leaflet · Спутниковая подложка из макета</span>
  </section>
</template>
