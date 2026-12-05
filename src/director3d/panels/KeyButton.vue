<template>
  <button
    v-if="timeline.open && (track || mainCamera(c)?.id === id)"
    type="button"
    :class="['d3-key-btn', { 'is-on': at !== undefined }]"
    :aria-pressed="at !== undefined"
    :aria-label="label"
    :title="label"
    @click="toggle"
  >
    <IconDiamond :size="12" :filled="at !== undefined" />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { commit } from '@/director3d/edit'
import { mainCamera, type TrackProperty } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import { sameTime } from '@/director3d/timeline'
import { IconDiamond } from '@/director3d/timelineIcons'
import { useTimeline } from '@/director3d/timelineState'
import { deleteKey, keyTimes, setKey, trackFor } from '@/director3d/trackEdit'

const props = defineProps<{ id: string; prop: TrackProperty }>()

const c = useDirector((s) => s.composition!)
const timeline = useTimeline()

const track = computed(() => trackFor(c.value.animation, props.id))
const at = computed(() => track.value && keyTimes(track.value, props.prop).find((k) => sameTime(k, timeline.value.time)))
const label = computed(() => t(at.value !== undefined ? 'd3t.keyHere' : 'd3t.keyNone'))

function toggle(e: MouseEvent) {
  e.preventDefault()
  const { time, set } = timeline.value
  if (track.value && at.value !== undefined) {
    commit(deleteKey(c.value, track.value, props.prop, at.value))
    return set({ picked: null })
  }
  const next = setKey(c.value, props.id, [props.prop], time, t('d3t.mainCamera'))
  commit(next)
  set({ picked: { kind: 'key', trackId: trackFor(next.animation, props.id)!.track.id, prop: props.prop, time } })
}
</script>
