<template>
  <span
    :class="['d3t-key', { 'is-summary': !prop, 'is-picked': picked }]"
    :style="{ left: `${Math.min(time, composition.animation.duration) * pps}px` }"
    :title="prop ? t('d3t.keyTip', time.toFixed(2)) : undefined"
    @pointerdown="down"
    @dblclick="prop && remove($event)"
  >
    <IconDiamond :size="prop ? 12 : 10" filled />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import type { Composition, TrackProperty } from '@/director3d/model'
import { sameTime } from '@/director3d/timeline'
import { IconDiamond } from '@/director3d/timelineIcons'
import { useTimeline } from '@/director3d/timelineState'
import { deleteKey, moveKey, type TrackRef } from '@/director3d/trackEdit'

const props = defineProps<{
  composition: Composition
  track: TrackRef
  prop: TrackProperty | null
  time: number
  pps: number
  commit: (next: Composition, transient?: boolean) => void
  select: (ids: string[]) => void
  seek: (time: number) => void
}>()

const DRAG_PX = 6

const chosen = useTimeline((s) => s.picked)
const picked = computed(() => {
  const p = chosen.value
  return p?.kind === 'key' && p.trackId === props.track.track.id && p.prop === props.prop && sameTime(p.time, props.time)
})

function down(e: PointerEvent) {
  e.stopPropagation()
  const { composition: c, track, prop, time, pps, commit, select, seek } = props
  const pick = (at: number) => useTimeline.getState().set({ picked: { kind: 'key', trackId: track.track.id, prop, time: at } })
  select([track.track.targetId])
  pick(time)
  seek(time)
  const el = e.currentTarget as HTMLElement
  const lane = el.parentElement!
  el.setPointerCapture(e.pointerId)
  const x0 = e.clientX
  let to = time
  let moved = false
  const move = (ev: PointerEvent) => {
    if (!moved && Math.abs(ev.clientX - x0) < DRAG_PX) return
    const at = Math.min(c.animation.duration, Math.max(0, Math.round((time + (ev.clientX - x0) / pps) * 100) / 100))
    if (at === to) return
    to = at
    if (!moved) lane.setPointerCapture(ev.pointerId)
    moved = true
    commit(to === time ? c : moveKey(c, track, time, to, prop ?? undefined), true)
    pick(to)
    seek(to)
  }
  const up = () => {
    lane.removeEventListener('pointermove', move)
    lane.removeEventListener('pointerup', up)
    if (moved) commit(to === time ? { ...c } : moveKey(c, track, time, to, prop ?? undefined))
  }
  lane.addEventListener('pointermove', move)
  lane.addEventListener('pointerup', up)
}

function remove(e: MouseEvent) {
  e.stopPropagation()
  props.commit(deleteKey(props.composition, props.track, props.prop!, props.time))
  useTimeline.getState().set({ picked: null })
}
</script>
