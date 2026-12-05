<template>
  <div class="d3-props">
    <template v-if="isCamera">
      <PhoneCamera :camera-id="targetId" :disabled="following" />
      <button ref="anchor" class="d3t-wide" :disabled="following" :title="following ? t('d3m.move.followBlocked') : undefined" @click="open = !open">
        <IconMove />{{ t('d3t.cameraMoves') }}
      </button>
      <div v-if="following" class="d3m-hint">{{ t('d3m.move.followBlocked') }}</div>
      <AiCameraMove :disabled="following" />
      <Popover :anchor="anchor" :open="open" placement="bottom" class="d3-menu d3t-move-menu" @close="open = false">
        <div v-for="append in [false, true]" :key="String(append)">
          <div class="d3t-menu-title">{{ t(append ? 'd3t.appendMove' : 'd3t.replaceMove') }}</div>
          <button v-for="m in CAMERA_MOVES" :key="m" class="cr-menu-item" @click="preset(m, append)"><IconMove :size="14" /><span>{{ t(`d3t.move.${m}`) }}</span></button>
        </div>
      </Popover>
    </template>
    <Field :label="t('d3t.duration')">
      <SliderRow :value="duration" :min="1" :max="MAX_DURATION" :step="0.1" :digits="1" wide @change="setDuration" />
    </Field>
    <PathPanel v-if="path && track" :key="path.id" :c="c" :path="path" :track="track" :camera="isCamera" />
    <DrawMenu v-else :target-id="targetId" :composition="c" :commit="commit" />
    <TrailPoint v-if="track && trailPoint >= 0 && !following" :c="c" :track="track" :index="trailPoint" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import Popover from '@/director3d/host/Popover.vue'
import AiCameraMove from '@/director3d/AiCameraMove.vue'
import PhoneCamera from '@/director3d/vcam/PhoneCamera.vue'
import { applyCameraMove, CAMERA_MOVES, type CameraMove } from '@/director3d/cameraMoves'
import DrawMenu from '@/director3d/DrawMenu.vue'
import { trailKeys } from '@/director3d/keyTrail'
import { mainCamera, MAX_DURATION } from '@/director3d/model'
import { Field, SliderRow } from '@/director3d/panels/fields'
import PathPanel from '@/director3d/PathPanel.vue'
import { pickPathOf } from '@/director3d/picked'
import { useDirector } from '@/director3d/store'
import { sameTime } from '@/director3d/timeline'
import { IconMove } from '@/director3d/timelineIcons'
import { useTimeline } from '@/director3d/timelineState'
import { trackFor } from '@/director3d/trackEdit'
import TrailPoint from '@/director3d/TrailPoint.vue'
import '@/director3d/styles/d3timeline.css'
import '@/director3d/styles/director3d.css'

const props = defineProps<{ targetId: string }>()

const c = useDirector((s) => s.composition!)
const { commit, notify } = useDirector.getState()
const time = useTimeline((s) => s.time)
const picked = useTimeline((s) => s.picked)
const anchor = ref<HTMLButtonElement | null>(null)
const open = ref(false)

const camera = computed(() => c.value.cameras.find((e) => e.id === props.targetId))
const isCamera = computed(() => !!camera.value)
const following = computed(() => !!camera.value?.followTargetId)
const track = computed(() => trackFor(c.value.animation, props.targetId))
const path = computed(() => (track.value?.track.motionPathId ? c.value.animation.motionPaths.find((p) => p.id === track.value!.track.motionPathId) : undefined))
const duration = computed(() => c.value.animation.duration)

const trailPoint = computed(() => {
  const at = picked.value
  if (!track.value || path.value || at?.kind !== 'key' || at.trackId !== track.value.track.id || at.prop !== 'position') return -1
  const keys = trailKeys(track.value)
  return keys.length >= 2 ? keys.findIndex((k) => sameTime(k.time, at.time)) : -1
})

function preset(move: CameraMove, append: boolean) {
  open.value = false
  const shot = mainCamera(c.value)!.id
  if (c.value.cameras.find((e) => e.id === shot)?.followTargetId) return notify(t('d3m.move.followBlocked'))
  const made = applyCameraMove(c.value, move, append, time.value, t('d3t.mainCamera'), t('d3t.autoPath.camera'))
  if (!made) return notify(t('d3t.noRoom'))
  const [next, start] = made
  commit(next)
  useTimeline.getState().set({ open: true, playing: false, time: start })
  pickPathOf(shot)
}

const setDuration = (v: number, transient: boolean) => commit({ ...c.value, animation: { ...c.value.animation, duration: Math.round(v * 10) / 10 } }, transient)
</script>
