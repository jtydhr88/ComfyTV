<template>
  <aside v-if="seg && track" class="d3-right">
    <header class="d3-right-head">{{ t('d3t.curveTitle') }}</header>
    <div class="d3-right-body"><CurveEditor :curve="segmentCurve(track, seg.prop, seg.span)" @change="change" /></div>
  </aside>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import { liveSegment, segmentCurve } from '@/director3d/curveEdit'
import CurveEditor from '@/director3d/CurveEditor.vue'
import type { SpeedCurve } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { setSpeedCurve, tracksOf } from '@/director3d/trackEdit'

const seg = useTimeline((s) => s.curve)
const c = useDirector((s) => s.composition)
const selectedId = useDirector((s) => s.selected[0])

const track = computed(() => (seg.value && c.value ? liveSegment(tracksOf(c.value.animation), seg.value, selectedId.value) : null))

watch([seg, track], () => {
  if (seg.value && !track.value) useTimeline.getState().set({ curve: null })
}, { immediate: true })

function change(curve: SpeedCurve, transient?: boolean) {
  const at = seg.value
  const { composition, commit } = useDirector.getState()
  const now = composition && at && liveSegment(tracksOf(composition.animation), at, selectedId.value)
  if (now) commit(setSpeedCurve(composition, now, at.prop, at.span, curve), transient)
}
</script>
