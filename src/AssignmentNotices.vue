<script setup>
import { shallowReactive, shallowRef, toRef, useTemplateRef, watch } from 'vue'
import { toElement, useClickOutside, useDocumentEventListener } from '@vuetify/v0'
import { IN_BROWSER } from '@vuetify/v0/constants'
import AssignmentNotice from './AssignmentNotice.vue'

const props = defineProps({
  notices: { type: Array, required: true },
  active: Boolean,
  stacked: Boolean,
})
const emit = defineEmits(['dismiss'])
const group = useTemplateRef('group')
const heights = shallowReactive(new Map())
const hovered = shallowRef(false)
const focused = shallowRef(false)
const expandedByTouch = shallowRef(false)
const documentHidden = shallowRef(IN_BROWSER && document.hidden)
const swipe = shallowRef(null)
const expanded = toRef(() => props.stacked && (hovered.value || focused.value || expandedByTouch.value))
const paused = toRef(() => !props.active || hovered.value || focused.value || expandedByTouch.value ||
  Boolean(swipe.value) || (props.stacked && documentHidden.value))

const visibleLimit = 3
const stackGap = 12
const stackPeek = 8
const minimumNoticeHeight = 80
const layout = toRef(() => {
  if (!props.stacked || !props.notices.length) return { height: 0, positions: [] }

  const visibleNotices = props.notices.slice(0, visibleLimit)
  const frontHeight = heights.get(visibleNotices[0].id) ?? minimumNoticeHeight
  let expandedHeight = 0
  const positions = visibleNotices.map((notice, index) => {
    const height = heights.get(notice.id) ?? minimumNoticeHeight
    const scale = expanded.value ? 1 : 1 - index * .05
    // Scaling from the bottom shortens the card, so lift it to keep each visible edge even.
    const offset = expanded.value ? expandedHeight : index * stackPeek + frontHeight * (1 - scale)
    expandedHeight += height + stackGap
    return {
      '--notice-offset': `${-offset}px`,
      '--notice-scale': scale,
      '--notice-height': `${expanded.value ? height : frontHeight}px`,
      zIndex: visibleLimit - index,
    }
  })
  return {
    height: expanded.value ? expandedHeight - stackGap : frontHeight + (visibleNotices.length - 1) * stackPeek,
    positions,
  }
})

if (props.stacked) {
  useDocumentEventListener('visibilitychange', () => { documentHidden.value = document.hidden })
  useClickOutside(() => toElement(group.value), () => { expandedByTouch.value = false })
}

watch([() => props.active, () => props.notices], ([active, notices]) => {
  if (active && notices.length) return
  hovered.value = false
  focused.value = false
  expandedByTouch.value = false
  swipe.value = null
})

function focusOut(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) focused.value = false
}

function afterLeave(element) {
  heights.delete(Number(element.dataset.noticeId))
  if (IN_BROWSER) focused.value = Boolean(toElement(group.value)?.contains(document.activeElement))
}

function startSwipe(event, id) {
  if (!props.stacked || swipe.value || event.button !== 0 || event.target.closest?.('button, a')) return
  event.currentTarget.setPointerCapture(event.pointerId)
  swipe.value = {
    id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, offset: 0,
  }
}

function moveSwipe(event) {
  const current = swipe.value
  if (current?.pointerId !== event.pointerId) return
  const distance = event.clientY - current.y
  const offset = distance < 0 ? distance / (1 + Math.abs(distance) / 24) : distance
  swipe.value = { ...current, offset }
}

function endSwipe(event) {
  const current = swipe.value
  if (current?.pointerId !== event.pointerId) return
  swipe.value = null
  if (event.type !== 'pointerup') return

  const distance = event.clientY - current.y
  const speed = distance / Math.max(1, event.timeStamp - current.time)
  if (distance >= 45 || (distance >= 8 && speed > .11)) {
    emit('dismiss', current.id)
  } else if (event.pointerType !== 'mouse' && Math.abs(distance) < 8 && Math.abs(event.clientX - current.x) < 8) {
    expandedByTouch.value = !expandedByTouch.value
  }
}
</script>

<template>
  <TransitionGroup ref="group" tag="div" class="assignment-notices"
    :class="{ 'assignment-notices-stacked': stacked }" :name="stacked ? 'stacked-notice' : 'assignment-notice'"
    :hidden="!active" :style="stacked ? { height: `${layout.height}px` } : undefined"
    @pointerenter="$event.pointerType === 'mouse' && (hovered = true)"
    @pointerleave="$event.pointerType === 'mouse' && (hovered = false)"
    @focusin="focused = true" @focusout="focusOut" @after-leave="afterLeave">
    <div v-for="(notice, index) in notices" :key="notice.id" class="assignment-notice-item"
      :class="{ 'notice-behind': stacked && index > 0 && !expanded, 'notice-swiping': swipe?.id === notice.id }"
      :data-notice-id="notice.id" :hidden="stacked && index >= visibleLimit"
      :style="[layout.positions[index], swipe?.id === notice.id ? { '--notice-swipe': `${swipe.offset}px` } : undefined]"
      @pointerdown="startSwipe($event, notice.id)" @pointermove="moveSwipe"
      @pointerup="endSwipe" @pointercancel="endSwipe" @lostpointercapture="endSwipe">
      <AssignmentNotice :notice="notice" :paused="paused || (stacked && index >= visibleLimit)"
        :measure="stacked" :behind="stacked && index > 0 && !expanded"
        @resize="heights.set(notice.id, $event)" @dismiss="emit('dismiss', notice.id)" />
    </div>
  </TransitionGroup>
</template>
