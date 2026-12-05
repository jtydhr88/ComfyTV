<template>
  <template v-if="span">
    <div class="d3t-bar" :style="{ left: `${from}px`, width: `${Math.max(2, to - from)}px` }" />
    <span v-if="resizable" class="d3t-bar-edge" :style="{ left: `${from - 12}px` }" :title="t('d3t.rangeEdge')" @pointerdown="drag(0, $event)" />
    <span v-if="resizable" class="d3t-bar-edge" :style="{ left: `${to + 7}px` }" :title="t('d3t.rangeEdge')" @pointerdown="drag(1, $event)" />
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import type { Composition } from '@/director3d/model'
import { keySpan, remap, rescaleTrack, type Span } from '@/director3d/rangeEdit'
import { useTimeline } from '@/director3d/timelineState'
import type { TrackRef } from '@/director3d/trackEdit'

const props = defineProps<{
  composition: Composition
  track: TrackRef
  pps: number
  commit: (next: Composition, transient?: boolean) => void
}>()

const MIN_SPAN = 0.1

const span = computed(() => keySpan(props.track))
const resizable = computed(() => !!span.value && span.value[1] - span.value[0] > 0.001)
const from = computed(() => Math.min(span.value![0], props.composition.animation.duration) * props.pps)
const to = computed(() => Math.min(span.value![1], props.composition.animation.duration) * props.pps)

function drag(edge: 0 | 1, e: PointerEvent) {
  e.stopPropagation()
  const { composition: c, track, pps, commit } = props
  const start = span.value!
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(e.pointerId)
  const x0 = e.clientX
  let range: Span = start
  const duration = c.animation.duration
  const move = (ev: PointerEvent) => {
    if (range === start && Math.abs(ev.clientX - x0) < 2) return
    const at = Math.round((start[edge] + (ev.clientX - x0) / pps) * 100) / 100
    const next: Span = edge ? [start[0], Math.min(duration, Math.max(at, start[0] + MIN_SPAN))] : [Math.max(0, Math.min(at, start[1] - MIN_SPAN)), start[1]]
    if (next[0] === range[0] && next[1] === range[1]) return
    range = next
    commit(rescaleTrack(c, track, start, range), true)
  }
  const up = () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
    if (range === start) return
    commit(rescaleTrack(c, track, start, range))
    const { picked, set } = useTimeline.getState()
    if (picked?.kind === 'key' && picked.trackId === track.track.id) set({ picked: { ...picked, time: remap(start, range, duration)(picked.time) } })
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
}
</script>
