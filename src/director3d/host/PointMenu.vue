<template>
  <div ref="el" class="d3-scope" :style="style" @pointerdown.stop>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, type CSSProperties } from 'vue'

import { pointPlace } from '@/director3d/host/popover'
import '@/director3d/styles/host.css'

const props = defineProps<{ x: number; y: number }>()

const el = ref<HTMLDivElement | null>(null)
const pos = ref<{ left: number; top: number } | null>(null)

const style = computed<CSSProperties>(() => (pos.value
  ? { left: `${pos.value.left}px`, top: `${pos.value.top}px` }
  : { left: `${props.x}px`, top: `${props.y}px`, visibility: 'hidden' }))

function place() {
  if (!el.value) return
  const r = el.value.getBoundingClientRect()
  pos.value = pointPlace(props.x, props.y, r.width, r.height, innerWidth, innerHeight)
}

onMounted(place)
watch(() => [props.x, props.y], place, { flush: 'post' })
</script>
