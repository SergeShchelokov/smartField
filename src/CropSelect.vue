<script setup>
import { useId } from 'vue'
import { Select } from '@vuetify/v0/components'
import { crops } from './stores/fields.js'
import chevronIcon from './assets/select-chevron.svg'

defineProps({ compact: Boolean, errorId: String })
const cropId = defineModel({ type: String })
const id = useId()
</script>

<template>
  <Select.Root v-model="cropId" mandatory>
    <Select.Activator class="crop-select" :class="{ 'compact-crop-select': compact }" label="Культура" aria-required="true"
      :aria-invalid="errorId ? 'true' : undefined" :aria-describedby="errorId">
      <Select.Value v-slot="{ selectedValue }">
        <template v-for="crop in crops" :key="crop.id">
          <span v-if="crop.id === selectedValue" class="crop-label">
            <i class="color-dot" :style="{ backgroundColor: crop.color }"></i>{{ crop.name }}
          </span>
        </template>
      </Select.Value>
      <Select.Placeholder>Выберите культуру</Select.Placeholder>
      <img class="select-chevron" :src="chevronIcon" alt="" />
    </Select.Activator>
    <Select.Content class="crop-options" :eager="compact">
      <Select.Item v-for="crop in crops" :id="`${id}-${crop.id}`" :key="crop.id" :value="crop.id" class="crop-option">
        <i class="color-dot" :style="{ backgroundColor: crop.color }"></i>{{ crop.name }}
      </Select.Item>
    </Select.Content>
  </Select.Root>
</template>

<style scoped>
.compact-crop-select { gap: 4px; min-height: 32px; padding: 0 12px; background: transparent; }
.compact-crop-select[aria-invalid="true"] { border-color: #f97066; }
</style>
