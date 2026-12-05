<template>
  <span v-if="false" />
</template>

<script setup lang="ts">
import { useRafFn } from '@vueuse/core'
import { computed, watch } from 'vue'

import { lookThroughTimeline, Playback } from '@/director3d/playback'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'

const engine = useDirector((s) => s.engine)
const c = useDirector((s) => s.composition)
const timeline = useTimeline()

const duration = computed(() => c.value?.animation.duration ?? 0)
const busy = computed(() => timeline.value.playing || timeline.value.exporting !== null)

watch(duration, (d) => {
  if (useTimeline.getState().time > d) timeline.value.set({ time: d })
}, { immediate: true })

watch([engine, c, () => timeline.value.time, () => timeline.value.open, () => timeline.value.playing] as const, ([e, scene, time, open, playing]) => {
  if (e && scene && (open || playing)) Playback.of(e).seek(time)
}, { immediate: true })

const frames = useRafFn(({ delta }) => {
  const { time: at, loop, set } = useTimeline.getState()
  let next = at + delta / 1000
  if (next >= duration.value) {
    if (!loop) return set({ time: duration.value, playing: false })
    next %= duration.value
  }
  set({ time: next })
}, { immediate: false })

watch(() => timeline.value.playing && !!duration.value, (on) => (on ? frames.resume() : frames.pause()), { immediate: true })

watch(() => timeline.value.playing, (playing, _, onCleanup) => {
  if (playing) onCleanup(lookThroughTimeline())
}, { immediate: true })

watch([engine, busy] as const, ([e, b]) => e?.gizmo.setEnabled(!b), { immediate: true })
</script>
