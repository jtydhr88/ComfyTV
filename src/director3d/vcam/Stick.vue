<template>
  <div
    class="vc-stick"
    :aria-label="label"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="set([0, 0])"
    @pointercancel="set([0, 0])"
  >
    <span :style="{ transform: `translate(${knob[0] * 50}%, ${knob[1] * 50}%)` }" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ label: string; onChange: (v: [number, number]) => void }>()

const knob = ref<[number, number]>([0, 0])

function set(v: [number, number]) {
  knob.value = v
  props.onChange([v[0], -v[1]])
}

function move(e: PointerEvent) {
  const el = e.currentTarget as HTMLDivElement
  if (!el.hasPointerCapture(e.pointerId)) return
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left - r.width / 2) / (r.width / 2)
  const y = (e.clientY - r.top - r.height / 2) / (r.height / 2)
  const len = Math.max(1, Math.hypot(x, y))
  set([x / len, y / len])
}

function down(e: PointerEvent) {
  const el = e.currentTarget as HTMLDivElement
  el.setPointerCapture(e.pointerId)
  move(e)
}
</script>
