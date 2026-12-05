<template>
  <Teleport v-if="open" :to="portalTarget()">
    <div ref="el" v-bind="$attrs" class="cr-popover d3-scope" :style="style" @wheel.stop>
      <slot />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { computed, onMounted, ref, watch, type CSSProperties } from 'vue'

import { GAP, layerAbove, MARGIN, portalTarget } from '@/director3d/host/popover'
import '@/director3d/styles/host.css'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  anchor: HTMLElement | null
  open: boolean
  placement?: 'top' | 'bottom'
  align?: 'start' | 'center'
}>(), { placement: 'top', align: 'start' })

const emit = defineEmits<{ close: [] }>()

const el = ref<HTMLDivElement | null>(null)
const pos = ref<{ left: number; top: number; zIndex?: number } | null>(null)

const style = computed<CSSProperties>(() => (pos.value
  ? { left: `${pos.value.left}px`, top: `${pos.value.top}px`, zIndex: pos.value.zIndex }
  : { visibility: 'hidden', left: 0, top: 0 }))

function place() {
  const { open, anchor, placement, align } = props
  if (!open || !anchor || !el.value) {
    pos.value = null
    return
  }
  const a = anchor.getBoundingClientRect()
  const p = el.value.getBoundingClientRect()
  let left = align === 'center' ? a.left + a.width / 2 - p.width / 2 : a.left
  left = Math.min(Math.max(MARGIN, left), innerWidth - p.width - MARGIN)
  const above = a.top - GAP - p.height
  const below = a.bottom + GAP
  const fitsAbove = above >= MARGIN
  const fitsBelow = below + p.height <= innerHeight - MARGIN
  const roomier = a.top > innerHeight - a.bottom ? above : below
  const top = placement === 'top' ? (fitsAbove ? above : fitsBelow ? below : roomier) : (fitsBelow ? below : fitsAbove ? above : roomier)
  pos.value = { left, top: Math.max(MARGIN, Math.min(top, innerHeight - p.height - MARGIN)), zIndex: layerAbove(anchor) }
}

onMounted(place)
watch(() => [props.open, props.anchor, props.placement, props.align], place, { flush: 'post' })

const page = () => (props.open ? document : null) as EventTarget | null

useEventListener(page, 'pointerdown', (e: Event) => {
  const target = e.target as Node
  if (!el.value?.contains(target) && !props.anchor?.contains(target)) emit('close')
}, true)

useEventListener(page, 'keydown', (e: Event) => {
  if ((e as KeyboardEvent).key !== 'Escape') return
  e.stopPropagation()
  emit('close')
  props.anchor?.focus()
}, true)
</script>
